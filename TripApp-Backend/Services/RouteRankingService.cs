using TripApp_Backend.Models;

namespace TripApp_Backend.Services;

public interface IRouteRankingService
{
    void Rank(List<TravelOption> routes, decimal? budget);
}

public class RouteRankingService : IRouteRankingService
{
    public void Rank(List<TravelOption> routes, decimal? budget)
    {
        if (routes.Count == 0) return;

        var hasBudget = budget.HasValue && budget.Value > 0;
        var budgetValue = hasBudget ? (double)budget!.Value : 0d;

        var wTime = hasBudget ? 0.35 : 0.44;
        var wCost = hasBudget ? 0.30 : 0.37;
        var wTransfers = hasBudget ? 0.15 : 0.19;
        var wBudget = hasBudget ? 0.20 : 0.0;

        var available = routes.Where(r => r.Available).ToList();

        var knownDurations = available
            .Select(r => r.DurationMinutes)
            .Where(v => v.HasValue && double.IsFinite(v.Value) && v.Value > 0)
            .Select(v => v!.Value)
            .ToList();
        var knownPrices = available
            .Select(r => r.EstimatedPrice.HasValue ? (double?)Convert.ToDouble(r.EstimatedPrice.Value) : null)
            .Where(v => v.HasValue && double.IsFinite(v.Value) && v.Value > 0)
            .Select(v => v!.Value)
            .ToList();
        var transferValues = available.Select(TransfersFor).ToList();

        var minDuration = knownDurations.Count > 0 ? knownDurations.Min() : 0;
        var maxDuration = knownDurations.Count > 0 ? knownDurations.Max() : 0;
        var minPrice = knownPrices.Count > 0 ? knownPrices.Min() : 0;
        var maxPrice = knownPrices.Count > 0 ? knownPrices.Max() : 0;
        var minTransfers = transferValues.Count > 0 ? transferValues.Min() : 0;
        var maxTransfers = transferValues.Count > 0 ? transferValues.Max() : 0;

        foreach (var route in routes)
        {
            route.Recommended = false;
            route.Rank = null;

            if (!route.Available)
            {
                route.Score = null;
                continue;
            }

            var transfers = TransfersFor(route);
            var duration = route.DurationMinutes;
            var price = route.EstimatedPrice.HasValue ? (double?)Convert.ToDouble(route.EstimatedPrice.Value) : null;
            var hasKnownDuration = duration.HasValue && double.IsFinite(duration.Value) && duration.Value > 0;
            var hasKnownPrice = price.HasValue && double.IsFinite(price.Value) && price.Value > 0;

            // Unknown/zero values are treated conservatively so missing data cannot
            // outrank real options just because a value is absent.
            var timeScore = hasKnownDuration
                ? Normalize(duration!.Value, minDuration, maxDuration, 0.5)
                : 0.35;
            var costScore = hasKnownPrice
                ? Normalize(price!.Value, minPrice, maxPrice, 0.5)
                : 0.35;
            var transferScore = Normalize(transfers, minTransfers, maxTransfers, 1);
            var budgetScore = BudgetFitScore(price, hasBudget, budgetValue);

            route.Score = (wTime * timeScore)
                        + (wCost * costScore)
                        + (wTransfers * transferScore)
                        + (wBudget * budgetScore);
        }

        var ranked = routes
            .Select((route, index) => new RankedRoute(route, index))
            .Where(x => x.Route.Available && x.Route.Score.HasValue)
            .OrderByDescending(x => x.Route.Score!.Value)
            .ThenBy(x => TransfersFor(x.Route))
            .ThenBy(x => x.Route.DurationMinutes ?? double.PositiveInfinity)
            .ThenBy(x => x.Route.EstimatedPrice.HasValue ? Convert.ToDouble(x.Route.EstimatedPrice.Value) : double.PositiveInfinity)
            .ThenBy(x => x.OriginalIndex)
            .ToList();

        for (var i = 0; i < ranked.Count; i++)
        {
            ranked[i].Route.Rank = i + 1;
            ranked[i].Route.Recommended = i == 0;
        }
    }

    public static int TransfersFor(TravelOption route)
    {
        var segments = route.Segments?.Count ?? 0;
        if (segments > 0) return Math.Max(0, segments - 1);
        return 0;
    }

    public static double BudgetFitScore(double? price, bool hasBudget, double budgetValue)
    {
        // Missing/invalid/zero price is unknown (not a free trip).
        if (!hasBudget || !price.HasValue || !double.IsFinite(price.Value) || price.Value <= 0)
            return 0.5;

        if (budgetValue <= 0)
            return 0.5;

        if (price.Value <= budgetValue)
            return 1.0;

        var overRatio = (price.Value - budgetValue) / budgetValue;
        return Math.Max(0.0, 1.0 - (0.8 * overRatio));
    }

    private static double Normalize(double value, double min, double max, double fallback)
    {
        if (!double.IsFinite(value)) return fallback;
        if (max <= min) return 1.0;
        return 1.0 - ((value - min) / (max - min));
    }

    private sealed record RankedRoute(TravelOption Route, int OriginalIndex);
}
