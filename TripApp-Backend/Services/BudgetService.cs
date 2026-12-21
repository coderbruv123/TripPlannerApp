using Microsoft.EntityFrameworkCore;
using TripApp_Backend.Data;
using TripApp_Backend.Dtos;
using TripApp_Backend.Models;

namespace TripApp_Backend.Services;

public class BudgetService : IBudgetService
{
    private readonly ApplicationDbContext _db;

    // Simple per-person-per-day defaults (USD, heuristic). User can override via EstimateInputs.Overrides.
    private static readonly Dictionary<string, decimal> PerDayDefaults = new(StringComparer.Ordinal)
    {
        ["Food"] = 35m,
        ["Activities"] = 25m,
        ["Shopping"] = 15m,
        ["Other"] = 10m,
    };

    public BudgetService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<BudgetResponseDto?> GetAsync(
        Guid tripId,
        Guid userId,
        BudgetEstimateInputDto? estimateInputs = null,
        CancellationToken ct = default)
    {
        if (!await OwnsTripAsync(tripId, userId, ct))
            return null;

        var rows = await LoadRowsAsync(tripId, ct);
        return BuildResponse(tripId, rows, estimateInputs);
    }

    public async Task<BudgetResponseDto?> UpdateAsync(
        Guid tripId,
        Guid userId,
        BudgetUpdateDto dto,
        CancellationToken ct = default)
    {
        if (!await OwnsTripAsync(tripId, userId, ct))
            return null;

        if (dto.Categories is not null)
        {
            foreach (var (key, amount) in dto.Categories)
            {
                // Only the six contract categories are stored. Matching is
                // case-insensitive so callers always get canonical keys back.
                var category = BudgetCategories.Keys.FirstOrDefault(
                    k => string.Equals(k, key, StringComparison.OrdinalIgnoreCase));

                if (category is null)
                    continue;

                var row = await _db.BudgetBreakdowns
                    .FirstOrDefaultAsync(
                        b => b.SavedTripId == tripId && b.Category == category, ct);

                if (row is null)
                {
                    _db.BudgetBreakdowns.Add(new BudgetBreakdown
                    {
                        SavedTripId = tripId,
                        Category = category,
                        Amount = amount
                    });
                }
                else
                {
                    row.Amount = amount;
                }
            }

            await _db.SaveChangesAsync(ct);
        }

        // POST answers with the same GET shape, reflecting the stored state.
        var rows = await LoadRowsAsync(tripId, ct);
        return BuildResponse(tripId, rows, dto.EstimateInputs);
    }

    private async Task<bool> OwnsTripAsync(
        Guid tripId,
        Guid userId,
        CancellationToken ct)
    {
        return await _db.SavedTrips
            .AnyAsync(trip => trip.Id == tripId && trip.UserId == userId, ct);
    }

    private async Task<List<BudgetBreakdown>> LoadRowsAsync(
        Guid tripId,
        CancellationToken ct)
    {
        return await _db.BudgetBreakdowns
            .Where(b => b.SavedTripId == tripId)
            .ToListAsync(ct);
    }

    private static BudgetResponseDto BuildResponse(
        Guid tripId,
        IEnumerable<BudgetBreakdown> rows,
        BudgetEstimateInputDto? inputs)
    {
        var response = new BudgetResponseDto { TripId = tripId };

        foreach (var row in rows)
        {
            if (response.Categories.ContainsKey(row.Category))
                response.Categories[row.Category] = row.Amount;
        }

        ApplyEstimates(response, inputs);
        return response;
    }

    public static void ApplyEstimates(BudgetResponseDto response, BudgetEstimateInputDto? inputs)
    {
        var nights = Math.Max(1, inputs?.Nights ?? 1);
        var travelers = Math.Max(1, inputs?.Travelers ?? 1);
        var routePrice = NormalizeMoney(inputs?.SelectedRoutePrice);
        var hotelPerNight = NormalizeMoney(inputs?.HotelPerNight);

        response.EstimateMeta = new BudgetEstimateMetaDto
        {
            Nights = nights,
            Travelers = travelers,
            SelectedRoutePrice = routePrice,
            HotelPerNight = hotelPerNight,
            Currency = "USD",
            IsEstimated = true
        };

        foreach (var key in BudgetCategories.Keys)
        {
            decimal estimate;
            if (inputs?.Overrides != null && TryGetOverride(inputs.Overrides, key, out var overridden))
            {
                estimate = NormalizeMoney(overridden) ?? 0m;
            }
            else if (key == "Transport")
            {
                estimate = routePrice ?? 0m;
            }
            else if (key == "Stay")
            {
                estimate = hotelPerNight.HasValue ? hotelPerNight.Value * nights : 0m;
            }
            else if (PerDayDefaults.TryGetValue(key, out var perDay))
            {
                estimate = perDay * nights * travelers;
            }
            else
            {
                estimate = 0m;
            }

            response.Estimates[key] = Math.Round(estimate, 2, MidpointRounding.AwayFromZero);
        }
    }

    private static bool TryGetOverride(Dictionary<string, decimal> overrides, string key, out decimal value)
    {
        foreach (var kv in overrides)
        {
            if (string.Equals(kv.Key, key, StringComparison.OrdinalIgnoreCase))
            {
                value = kv.Value;
                return true;
            }
        }
        value = 0m;
        return false;
    }

    private static decimal? NormalizeMoney(decimal? value)
    {
        if (!value.HasValue) return null;
        if (value.Value < 0) return 0m;
        return Math.Round(value.Value, 2, MidpointRounding.AwayFromZero);
    }
}
