using TripApp_Backend.Models;
using TripApp_Backend.Services;
using Xunit;

namespace TripApp_Backend.Tests;

public class RouteRankingServiceTests
{
    private readonly RouteRankingService _svc = new();

    [Fact]
    public void Rank_WithBudget_UsesExpectedWeights()
    {
        // Two routes: A is faster/cheaper but over budget; B is within budget.
        // With budget, budget fit matters (0.20). B should win because it is within budget
        // while A is far over budget, given similar other factors.
        var routes = new List<TravelOption>
        {
            new()
            {
                Type = "Car", Name = "A", Available = true,
                DurationMinutes = 60, EstimatedPrice = 200m,
                Segments = [new TravelSegment { Type = "Car" }]
            },
            new()
            {
                Type = "Bus", Name = "B", Available = true,
                DurationMinutes = 90, EstimatedPrice = 80m,
                Segments = [new TravelSegment { Type = "Bus" }]
            }
        };

        _svc.Rank(routes, budget: 100m);

        var a = routes.Single(r => r.Name == "A");
        var b = routes.Single(r => r.Name == "B");

        Assert.True(b.Score > a.Score);
        Assert.True(b.Recommended);
        Assert.Equal(1, b.Rank);
        Assert.Equal(2, a.Rank);

        // Verify the score reflects the documented weights (0.35 time / 0.30 cost / 0.15 transfers / 0.20 budget).
        // A: time best => timeScore 1, cost worst => 0, transfers equal => 1, budget over => 1 - 0.8*((200-100)/100)=0.2
        // scoreA = 0.35*1 + 0.30*0 + 0.15*1 + 0.20*0.2 = 0.54
        // B: time worst => 0, cost best => 1, transfers equal => 1, budget within => 1
        // scoreB = 0.35*0 + 0.30*1 + 0.15*1 + 0.20*1 = 0.65
        Assert.Equal(0.54, a.Score!.Value, 3);
        Assert.Equal(0.65, b.Score!.Value, 3);
    }

    [Fact]
    public void Rank_WithoutBudget_UsesExpectedWeights()
    {
        var routes = new List<TravelOption>
        {
            new()
            {
                Type = "Car", Name = "FastExpensive", Available = true,
                DurationMinutes = 60, EstimatedPrice = 200m,
                Segments = [new TravelSegment { Type = "Car" }]
            },
            new()
            {
                Type = "Bus", Name = "SlowCheap", Available = true,
                DurationMinutes = 120, EstimatedPrice = 50m,
                Segments = [new TravelSegment { Type = "Bus" }]
            }
        };

        _svc.Rank(routes, budget: null);

        var fast = routes.Single(r => r.Name == "FastExpensive");
        var slow = routes.Single(r => r.Name == "SlowCheap");

        // No budget: 0.44 time / 0.37 cost / 0.19 transfers / 0 budget
        // Fast: time 1, cost 0, transfers 1 => 0.44 + 0 + 0.19 = 0.63
        // Slow: time 0, cost 1, transfers 1 => 0 + 0.37 + 0.19 = 0.56
        Assert.Equal(0.63, fast.Score!.Value, 3);
        Assert.Equal(0.56, slow.Score!.Value, 3);
        Assert.True(fast.Recommended);
        Assert.Equal(1, fast.Rank);
    }

    [Fact]
    public void BudgetFitScore_ReturnsExpectedValues()
    {
        // Within budget
        Assert.Equal(1.0, RouteRankingService.BudgetFitScore(80, true, 100), 3);
        // Over budget: 1 - 0.8 * ((150-100)/100) = 1 - 0.4 = 0.6
        Assert.Equal(0.6, RouteRankingService.BudgetFitScore(150, true, 100), 3);
        // Way over budget clamps at 0
        Assert.Equal(0.0, RouteRankingService.BudgetFitScore(500, true, 100), 3);
        // Unknown price
        Assert.Equal(0.5, RouteRankingService.BudgetFitScore(null, true, 100), 3);
        // No budget
        Assert.Equal(0.5, RouteRankingService.BudgetFitScore(80, false, 0), 3);
    }

    [Fact]
    public void Rank_TieBreakers_FewerTransfers_ThenShorterDuration_ThenLowerPrice()
    {
        // Same score components by making all normalized factors equal (same duration/price/transfers)
        // then differentiate by tie-breakers.
        var routes = new List<TravelOption>
        {
            new()
            {
                Type = "A", Name = "MoreTransfers", Available = true,
                DurationMinutes = 100, EstimatedPrice = 50m,
                Segments = [new TravelSegment(), new TravelSegment(), new TravelSegment()] // 2 transfers
            },
            new()
            {
                Type = "B", Name = "FewerTransfers", Available = true,
                DurationMinutes = 100, EstimatedPrice = 50m,
                Segments = [new TravelSegment()] // 0 transfers
            }
        };

        _svc.Rank(routes, budget: null);

        Assert.True(routes.Single(r => r.Name == "FewerTransfers").Recommended);
        Assert.Equal(1, routes.Single(r => r.Name == "FewerTransfers").Rank);
        Assert.Equal(2, routes.Single(r => r.Name == "MoreTransfers").Rank);
    }

    [Fact]
    public void Rank_UnavailableRoutes_AreNotRanked()
    {
        var routes = new List<TravelOption>
        {
            new() { Type = "Train", Name = "Train", Available = false, Message = "Unavailable" },
            new() { Type = "Car", Name = "Car", Available = true, DurationMinutes = 60, EstimatedPrice = 20m, Segments = [new TravelSegment()] }
        };

        _svc.Rank(routes, budget: 100m);

        var train = routes.Single(r => r.Name == "Train");
        var car = routes.Single(r => r.Name == "Car");
        Assert.Null(train.Score);
        Assert.Null(train.Rank);
        Assert.False(train.Recommended);
        Assert.True(car.Recommended);
        Assert.Equal(1, car.Rank);
    }

    [Fact]
    public void Rank_FlightWithMissingOrZeroPriceOrDuration_DoesNotWinOverRealRoute()
    {
        // A real car route with known values should beat an estimated flight that has
        // missing/zero price+duration (missing data must not be an advantage).
        var routes = new List<TravelOption>
        {
            new()
            {
                Type = "Flight", Name = "Fly (bad data)", Available = true,
                DurationMinutes = 0, EstimatedPrice = 0m, Estimated = true,
                Segments = [new TravelSegment { Type = "Flight" }]
            },
            new()
            {
                Type = "Car", Name = "Drive", Available = true,
                DurationMinutes = 120, EstimatedPrice = 60m, Estimated = true,
                Segments = [new TravelSegment { Type = "Car" }]
            }
        };

        _svc.Rank(routes, budget: 100m);

        var flight = routes.Single(r => r.Type == "Flight");
        var car = routes.Single(r => r.Type == "Car");

        Assert.True(car.Recommended);
        Assert.True(car.Score > flight.Score);
        Assert.Equal(1, car.Rank);
        Assert.Equal(2, flight.Rank);
    }
}
