using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using TripApp_Backend.Data;
using TripApp_Backend.Dtos;
using TripApp_Backend.Models;
using TripApp_Backend.Services;
using Xunit;

namespace TripApp_Backend.Tests;

public class ItineraryPlanTests
{
    private static ApplicationDbContext CreateDb()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new ApplicationDbContext(options);
    }

    [Fact]
    public async Task ReplaceAndGetPlan_RestoresStopsLegsSegmentsInOrder_AccountScoped()
    {
        await using var db = CreateDb();
        var userId = Guid.NewGuid();
        var otherUser = Guid.NewGuid();
        var tripId = Guid.NewGuid();

        db.SavedTrips.Add(new SavedTrip
        {
            Id = tripId,
            UserId = userId,
            Title = "Test trip",
            Country = "NP",
            From = "2026-01-01",
            To = "2026-01-03",
            Travelers = 2,
            OriginLat = 27.7,
            OriginLng = 85.3,
            DestinationLat = 27.67,
            DestinationLng = 85.42,
            Url = "/trip?x=1",
            CreatedAt = DateTime.UtcNow
        });
        await db.SaveChangesAsync();

        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?> { ["LoadTest:UseMockExternalData"] = "true" }).Build();
        var service = new ItineraryService(db, new OpenRouteService(new HttpClient(), config), NullLogger<ItineraryService>.Instance);

        // stops
        await service.AddAsync(new ItineraryStopUpsertDto { DayIndex = 0, Name = "A", Country = "NP", Latitude = 1, Longitude = 2, Kind = "place" }, userId, tripId);
        await service.AddAsync(new ItineraryStopUpsertDto { DayIndex = 0, Name = "B", Country = "NP", Latitude = 3, Longitude = 4, Kind = "place" }, userId, tripId);

        // legs (out of order on purpose)
        await service.ReplaceLegsAsync(userId, tripId, new List<ItineraryLegUpsertDto>
        {
            new() { DayIndex = 0, Order = 2, FromName = "B", ToName = "C", Mode = "walk", DistanceKm = 1.2, DurationMinutes = 15 },
            new() { DayIndex = 0, Order = 1, FromName = "A", ToName = "B", Mode = "drive", DistanceKm = 5.0, DurationMinutes = 10, EstimatedPrice = 12.5m, Currency = "USD", Provider = "Indicative estimate", Estimated = true }
        });

        // segments
        await service.ReplaceSegmentsAsync(userId, tripId, new List<ItinerarySegmentUpsertDto>
        {
            new() { DayIndex = 0, Order = 2, Type = "transfer", Name = "Walk", FromName = "Station", ToName = "Hotel", DistanceKm = 0.4, DurationMinutes = 6 },
            new() { DayIndex = 0, Order = 1, Type = "flight", Name = "Flight", FromName = "KTM", ToName = "PKR", DistanceKm = 150, DurationMinutes = 25, Message = "Indicative" }
        });

        var plan = await service.GetPlanAsync(userId, tripId);

        Assert.NotNull(plan);
        Assert.Equal(2, plan!.Stops.Count);
        Assert.Equal("A", plan.Stops[0].Name);
        Assert.Equal("B", plan.Stops[1].Name);

        Assert.Equal(2, plan.Legs.Count);
        Assert.Equal("A", plan.Legs[0].FromName); // order 1 first
        Assert.Equal("B", plan.Legs[1].FromName); // order 2 second
        Assert.Equal(12.5m, plan.Legs[0].EstimatedPrice);

        Assert.Equal(2, plan.Segments.Count);
        Assert.Equal("flight", plan.Segments[0].Type);
        Assert.Equal("transfer", plan.Segments[1].Type);

        // account scoping
        var otherPlan = await service.GetPlanAsync(otherUser, tripId);
        Assert.Null(otherPlan);
        var otherLegs = await service.ReplaceLegsAsync(otherUser, tripId, new List<ItineraryLegUpsertDto>());
        Assert.Null(otherLegs);
    }
}
