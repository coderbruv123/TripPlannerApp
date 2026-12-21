using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TripApp_Backend.Data;
using TripApp_Backend.Dtos;
using TripApp_Backend.Models;

namespace TripApp_Backend.Services;

public class ItineraryService : ITripItineraryService
{
    private readonly ApplicationDbContext _db;
    private readonly OpenRouteService _routeService;
    private readonly ILogger<ItineraryService> _logger;

    public ItineraryService(
        ApplicationDbContext db,
        OpenRouteService routeService,
        ILogger<ItineraryService> logger)
    {
        _db = db;
        _routeService = routeService;
        _logger = logger;
    }

    public async Task<List<ItineraryStop>> LoadAsync(
        Guid userId,
        Guid savedTripId)
    {
        // Defence-in-depth: the controller already validated the trip
        // belongs to the user, but this filter is cheap and safe.
        var savedTrip = await _db.SavedTrips
            .FirstOrDefaultAsync(t => t.Id == savedTripId && t.UserId == userId);

        if (savedTrip is null)
            return [];

        return await _db.ItineraryStops
            .Where(s => s.SavedTripId == savedTripId)
            .OrderBy(s => s.DayIndex)
            .ThenBy(s => s.Order)
            .ToListAsync();
    }

    public async Task<List<ItineraryLegDto>?> GetLegsAsync(
        Guid userId,
        Guid savedTripId,
        int dayIndex,
        CancellationToken ct = default)
    {
        // Same account scope as every other itinerary call. The controller
        // turns null into 404 so a foreign trip looks like a missing one.
        var ownsTrip = await _db.SavedTrips
            .AnyAsync(t => t.Id == savedTripId && t.UserId == userId, ct);

        if (!ownsTrip)
            return null;

        var stops = await _db.ItineraryStops
            .Where(s => s.SavedTripId == savedTripId && s.DayIndex == dayIndex)
            .OrderBy(s => s.Order)
            .ThenBy(s => s.Id)
            .ToListAsync(ct);

        var legs = new List<ItineraryLegDto>();

        for (var i = 0; i < stops.Count - 1; i++)
            legs.Add(await BuildLegAsync(stops[i], stops[i + 1]));

        return legs;
    }

    private async Task<ItineraryLegDto> BuildLegAsync(
        ItineraryStop from,
        ItineraryStop to)
    {
        var leg = new ItineraryLegDto
        {
            FromStopId = from.Id,
            ToStopId = to.Id
        };

        try
        {
            var json = await _routeService.GetRouteAsync(
                new TripRequest
                {
                    OriginLat = from.Latitude,
                    OriginLng = from.Longitude,
                    DestinationLat = to.Latitude,
                    DestinationLng = to.Longitude
                },
                "foot-walking");

            using var document = JsonDocument.Parse(json);

            if (!document.RootElement.TryGetProperty("features", out var features) ||
                features.GetArrayLength() == 0)
            {
                leg.Estimated = true;
                leg.DistanceKm = Math.Round(StraightLineKm(from, to), 2);
                leg.Reason =
                    "No walking route was returned for this leg. Showing straight-line distance only.";
                return leg;
            }

            var summary = features[0]
                .GetProperty("properties")
                .GetProperty("summary");

            leg.DistanceKm = Math.Round(
                summary.GetProperty("distance").GetDouble() / 1000, 2);
            leg.DurationMinutes = Math.Round(
                summary.GetProperty("duration").GetDouble() / 60, 1);
            leg.Available = true;

            return leg;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(
                ex,
                "Walking route unavailable for itinerary leg {FromId} -> {ToId}",
                from.Id,
                to.Id);

            // Never fabricate a travel time: only a straight-line distance is
            // defensible when the routing provider is down or unreachable.
            leg.Estimated = true;
            leg.DistanceKm = Math.Round(StraightLineKm(from, to), 2);
            leg.DurationMinutes = null;
            leg.Reason =
                "Walking route is unavailable right now. Showing straight-line distance only.";

            return leg;
        }
    }

    private static double StraightLineKm(ItineraryStop from, ItineraryStop to)
    {
        const double earthRadiusKm = 6371;

        var fromLat = from.Latitude * Math.PI / 180;
        var toLat = to.Latitude * Math.PI / 180;
        var dLat = (to.Latitude - from.Latitude) * Math.PI / 180;
        var dLon = (to.Longitude - from.Longitude) * Math.PI / 180;

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(fromLat) * Math.Cos(toLat) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        var c = 2 * Math.Atan2(
            Math.Sqrt(a),
            Math.Sqrt(Math.Max(0, 1 - a)));

        return earthRadiusKm * c;
    }

    public async Task UpsertAsync(
        ItineraryStopUpsertDto dto,
        Guid userId,
        Guid savedTripId)
    {
        var savedTrip = await _db.SavedTrips
            .FirstOrDefaultAsync(t => t.Id == savedTripId && t.UserId == userId);

        if (savedTrip is null)
            throw new ArgumentException("Saved trip not found or does not belong to you.", nameof(savedTripId));

        var stop = await _db.ItineraryStops
            .FirstOrDefaultAsync(s => s.Id == dto.Id && s.SavedTripId == savedTripId);

        if (stop is null)
        {
            stop = new ItineraryStop
            {
                SavedTripId = savedTripId,
                DayIndex = dto.DayIndex,
                Order = dto.Order,
                Name = dto.Name,
                Country = dto.Country,
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                Kind = dto.Kind,
                PlannedStart = dto.PlannedStart,
                PlannedEnd = dto.PlannedEnd,
                OpeningHours = dto.OpeningHours,
                Notes = dto.Notes,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _db.ItineraryStops.Add(stop);
        }
        else
        {
            stop.DayIndex = dto.DayIndex;
            stop.Order = dto.Order;
            stop.Name = dto.Name;
            stop.Country = dto.Country;
            stop.Latitude = dto.Latitude;
            stop.Longitude = dto.Longitude;
            stop.Kind = dto.Kind;
            stop.PlannedStart = dto.PlannedStart;
            stop.PlannedEnd = dto.PlannedEnd;
            stop.OpeningHours = dto.OpeningHours;
            stop.Notes = dto.Notes;
            stop.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
    }

    public async Task<ItineraryStop> AddAsync(
        ItineraryStopUpsertDto dto,
        Guid userId,
        Guid savedTripId)
    {
        var savedTrip = await _db.SavedTrips
            .FirstOrDefaultAsync(t => t.Id == savedTripId && t.UserId == userId);

        if (savedTrip is null)
            throw new ArgumentException("Saved trip not found or does not belong to you.", nameof(savedTripId));

        var maxOrder = await _db.ItineraryStops
            .Where(s => s.SavedTripId == savedTripId)
            .MaxAsync(s => (int?)s.Order) ?? -1;

        var stop = new ItineraryStop
        {
            SavedTripId = savedTripId,
            DayIndex = dto.DayIndex,
            Order = maxOrder + 1,
            Name = dto.Name,
            Country = dto.Country,
            Latitude = dto.Latitude,
            Longitude = dto.Longitude,
            Kind = dto.Kind,
            PlannedStart = dto.PlannedStart,
            PlannedEnd = dto.PlannedEnd,
            OpeningHours = dto.OpeningHours,
            Notes = dto.Notes,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.ItineraryStops.Add(stop);
        await _db.SaveChangesAsync();

        return stop;
    }

    /// <summary>
    /// True only when the saved trip exists and belongs to <paramref name="userId"/>.
    /// Every write below checks this first so one account can never touch
    /// another account's itinerary.
    /// </summary>
    private Task<bool> OwnsTripAsync(Guid userId, Guid savedTripId) =>
        _db.SavedTrips.AnyAsync(t => t.Id == savedTripId && t.UserId == userId);

    public async Task RemoveAsync(string id, Guid userId, Guid savedTripId)
    {
        if (!await OwnsTripAsync(userId, savedTripId))
            return;

        var stop = await _db.ItineraryStops
            .FirstOrDefaultAsync(s => s.Id == id && s.SavedTripId == savedTripId);

        if (stop is null)
            return;

        _db.ItineraryStops.Remove(stop);
        await _db.SaveChangesAsync();
    }

    public async Task ReorderAsync(
        Guid userId,
        Guid savedTripId,
        string[] orderedIds)
    {
        if (orderedIds == null || orderedIds.Length == 0)
            return;

        if (!await OwnsTripAsync(userId, savedTripId))
            return;

        var stops = await _db.ItineraryStops
            .Where(s => s.SavedTripId == savedTripId)
            .Where(s => orderedIds.Contains(s.Id))
            .ToListAsync();

        if (stops.Count != orderedIds.Length)
            throw new ArgumentException("One or more stop ids are not owned by this trip.", nameof(orderedIds));

        // Order by the caller's requested sequence, not the DB's natural order.
        var orderedIndex = new Dictionary<string, int>();
        for (var i = 0; i < orderedIds.Length; i++)
        {
            orderedIndex[orderedIds[i]] = i;
        }

        foreach (var stop in stops)
        {
            stop.Order = orderedIndex[stop.Id];
            stop.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
    }

    public async Task ClearAllAsync(Guid userId, Guid savedTripId)
    {
        if (!await OwnsTripAsync(userId, savedTripId))
            return;

        var stops = await _db.ItineraryStops
            .Where(s => s.SavedTripId == savedTripId)
            .ToListAsync();

        _db.ItineraryStops.RemoveRange(stops);

        await _db.SaveChangesAsync();
    }

    public async Task<SavedTripItineraryPlanDto?> GetPlanAsync(Guid userId, Guid savedTripId, CancellationToken ct = default)
    {
        if (!await OwnsTripAsync(userId, savedTripId))
            return null;

        var stops = await _db.ItineraryStops
            .Where(s => s.SavedTripId == savedTripId)
            .OrderBy(s => s.DayIndex).ThenBy(s => s.Order).ThenBy(s => s.Id)
            .Select(s => new ItineraryStopListDto
            {
                Id = s.Id,
                DayIndex = s.DayIndex,
                Order = s.Order,
                Name = s.Name,
                Country = s.Country,
                Latitude = s.Latitude,
                Longitude = s.Longitude,
                Kind = s.Kind,
                PlannedStart = s.PlannedStart,
                PlannedEnd = s.PlannedEnd,
                OpeningHours = s.OpeningHours,
                Notes = s.Notes
            })
            .ToListAsync(ct);

        var legs = await _db.ItineraryLegs
            .Where(l => l.SavedTripId == savedTripId)
            .OrderBy(l => l.DayIndex).ThenBy(l => l.Order).ThenBy(l => l.Id)
            .Select(l => new ItineraryLegRecordDto
            {
                Id = l.Id,
                DayIndex = l.DayIndex,
                Order = l.Order,
                FromStopId = l.FromStopId,
                ToStopId = l.ToStopId,
                FromName = l.FromName,
                ToName = l.ToName,
                Mode = l.Mode,
                Name = l.Name,
                DistanceKm = l.DistanceKm,
                DurationMinutes = l.DurationMinutes,
                EstimatedPrice = l.EstimatedPrice,
                Currency = l.Currency,
                Provider = l.Provider,
                Estimated = l.Estimated,
                Geometry = l.Geometry,
                Notes = l.Notes
            })
            .ToListAsync(ct);

        var segments = await _db.ItineraryRouteSegments
            .Where(s => s.SavedTripId == savedTripId)
            .OrderBy(s => s.DayIndex).ThenBy(s => s.Order).ThenBy(s => s.Id)
            .Select(s => new ItinerarySegmentRecordDto
            {
                Id = s.Id,
                DayIndex = s.DayIndex,
                Order = s.Order,
                LegId = s.LegId,
                Type = s.Type,
                Name = s.Name,
                FromName = s.FromName,
                ToName = s.ToName,
                DistanceKm = s.DistanceKm,
                DurationMinutes = s.DurationMinutes,
                Geometry = s.Geometry,
                Message = s.Message
            })
            .ToListAsync(ct);

        return new SavedTripItineraryPlanDto { Stops = stops, Legs = legs, Segments = segments };
    }

    public async Task<List<ItineraryLegRecordDto>?> ReplaceLegsAsync(Guid userId, Guid savedTripId, List<ItineraryLegUpsertDto> legs, CancellationToken ct = default)
    {
        if (!await OwnsTripAsync(userId, savedTripId))
            return null;

        var existing = await _db.ItineraryLegs.Where(l => l.SavedTripId == savedTripId).ToListAsync(ct);
        if (existing.Count > 0) _db.ItineraryLegs.RemoveRange(existing);

        var now = DateTime.UtcNow;
        var entities = (legs ?? []).Select((l, i) => new ItineraryLeg
        {
            Id = string.IsNullOrWhiteSpace(l.Id) ? Guid.NewGuid().ToString("N") : l.Id!,
            SavedTripId = savedTripId,
            DayIndex = l.DayIndex,
            Order = l.Order != 0 ? l.Order : i,
            FromStopId = l.FromStopId,
            ToStopId = l.ToStopId,
            FromName = l.FromName ?? string.Empty,
            ToName = l.ToName ?? string.Empty,
            Mode = string.IsNullOrWhiteSpace(l.Mode) ? "drive" : l.Mode,
            Name = l.Name,
            DistanceKm = l.DistanceKm,
            DurationMinutes = l.DurationMinutes,
            EstimatedPrice = l.EstimatedPrice,
            Currency = l.Currency,
            Provider = l.Provider,
            Estimated = l.Estimated,
            Geometry = l.Geometry,
            Notes = l.Notes,
            CreatedAt = now,
            UpdatedAt = now
        }).ToList();

        if (entities.Count > 0) await _db.ItineraryLegs.AddRangeAsync(entities, ct);
        await _db.SaveChangesAsync(ct);

        return entities.OrderBy(l => l.DayIndex).ThenBy(l => l.Order).ThenBy(l => l.Id)
            .Select(l => new ItineraryLegRecordDto
            {
                Id = l.Id, DayIndex = l.DayIndex, Order = l.Order,
                FromStopId = l.FromStopId, ToStopId = l.ToStopId,
                FromName = l.FromName, ToName = l.ToName,
                Mode = l.Mode, Name = l.Name,
                DistanceKm = l.DistanceKm, DurationMinutes = l.DurationMinutes,
                EstimatedPrice = l.EstimatedPrice, Currency = l.Currency,
                Provider = l.Provider, Estimated = l.Estimated,
                Geometry = l.Geometry, Notes = l.Notes
            }).ToList();
    }

    public async Task<List<ItinerarySegmentRecordDto>?> ReplaceSegmentsAsync(Guid userId, Guid savedTripId, List<ItinerarySegmentUpsertDto> segments, CancellationToken ct = default)
    {
        if (!await OwnsTripAsync(userId, savedTripId))
            return null;

        var existing = await _db.ItineraryRouteSegments.Where(s => s.SavedTripId == savedTripId).ToListAsync(ct);
        if (existing.Count > 0) _db.ItineraryRouteSegments.RemoveRange(existing);

        var now = DateTime.UtcNow;
        var entities = (segments ?? []).Select((s, i) => new ItineraryRouteSegment
        {
            Id = string.IsNullOrWhiteSpace(s.Id) ? Guid.NewGuid().ToString("N") : s.Id!,
            SavedTripId = savedTripId,
            DayIndex = s.DayIndex,
            Order = s.Order != 0 ? s.Order : i,
            LegId = s.LegId,
            Type = s.Type ?? string.Empty,
            Name = s.Name,
            FromName = s.FromName,
            ToName = s.ToName,
            DistanceKm = s.DistanceKm,
            DurationMinutes = s.DurationMinutes,
            Geometry = s.Geometry,
            Message = s.Message,
            CreatedAt = now,
            UpdatedAt = now
        }).ToList();

        if (entities.Count > 0) await _db.ItineraryRouteSegments.AddRangeAsync(entities, ct);
        await _db.SaveChangesAsync(ct);

        return entities.OrderBy(s => s.DayIndex).ThenBy(s => s.Order).ThenBy(s => s.Id)
            .Select(s => new ItinerarySegmentRecordDto
            {
                Id = s.Id, DayIndex = s.DayIndex, Order = s.Order, LegId = s.LegId,
                Type = s.Type, Name = s.Name, FromName = s.FromName, ToName = s.ToName,
                DistanceKm = s.DistanceKm, DurationMinutes = s.DurationMinutes,
                Geometry = s.Geometry, Message = s.Message
            }).ToList();
    }
}
