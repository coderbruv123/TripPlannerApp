namespace TripApp_Backend.Models;

public class TravelOption
{
    public string Type { get; set; } = "";

    public string Name { get; set; } = "";

    public bool Available { get; set; }

    public double? DistanceKm { get; set; }

    public double? DurationMinutes { get; set; }

    public decimal? EstimatedPrice { get; set; }

    public string? Provider { get; set; }

    public string? Geometry { get; set; }

    public string? Message { get; set; }

    /// <summary>True when returned values are heuristic estimates, not live data.</summary>
    public bool? Estimated { get; set; }

    /// <summary>Currency code for EstimatedPrice, when applicable (e.g. "USD").</summary>
    public string? Currency { get; set; }

    public List<TravelSegment> Segments { get; set; } = new();

    /// <summary>Server-computed recommendation score (higher is better). Null when not ranked.</summary>
    public double? Score { get; set; }

    /// <summary>1-based rank among ranked routes (1 = recommended). Null when not ranked.</summary>
    public int? Rank { get; set; }

    /// <summary>True for the top-ranked route.</summary>
    public bool Recommended { get; set; }
}