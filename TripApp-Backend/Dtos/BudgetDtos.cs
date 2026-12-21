using TripApp_Backend.Models;

namespace TripApp_Backend.Dtos;

/// <summary>
/// Wire shape for GET and POST /api/trips/{tripId}/budget. All six fixed
/// categories are always present; an unset category is serialized as 0.
/// </summary>
public class BudgetResponseDto
{
    public Guid TripId { get; set; }

    public Dictionary<string, decimal> Categories { get; set; } =
        new(StringComparer.Ordinal);

    /// <summary>Estimated expenses per category (additive; same 6 keys). </summary>
    public Dictionary<string, decimal> Estimates { get; set; } =
        new(StringComparer.Ordinal);

    public BudgetEstimateMetaDto EstimateMeta { get; set; } = new();

    public BudgetResponseDto()
    {
        foreach (var key in BudgetCategories.Keys)
        {
            Categories[key] = 0m;
            Estimates[key] = 0m;
        }
    }
}

public class BudgetEstimateMetaDto
{
    public int Nights { get; set; }
    public int Travelers { get; set; } = 1;
    public decimal? SelectedRoutePrice { get; set; }
    public decimal? HotelPerNight { get; set; }
    public string Currency { get; set; } = "USD";
    /// <summary>True when values include heuristic defaults (not live quotes).</summary>
    public bool IsEstimated { get; set; } = true;
}

/// <summary>
/// Inbound budget payload. Only the supplied categories are changed; omitted
/// ones keep their current value. tripId in the body is optional but, when
/// supplied, must match the route tripId.
/// </summary>
public class BudgetUpdateDto
{
    public Guid TripId { get; set; }

    public Dictionary<string, decimal>? Categories { get; set; }

    /// <summary>Optional inputs for server-side estimate calculation (additive).</summary>
    public BudgetEstimateInputDto? EstimateInputs { get; set; }
}

public class BudgetEstimateInputDto
{
    /// <summary>Chosen route estimated price (USD).</summary>
    public decimal? SelectedRoutePrice { get; set; }
    /// <summary>Selected hotel price per night (USD). Null when unknown.</summary>
    public decimal? HotelPerNight { get; set; }
    public int? Nights { get; set; }
    public int? Travelers { get; set; }
    /// <summary>Explicit per-category estimate overrides (USD total for category).</summary>
    public Dictionary<string, decimal>? Overrides { get; set; }
}
