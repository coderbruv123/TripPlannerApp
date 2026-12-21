namespace TripApp_Backend.Models;

/// <summary>
/// A persisted transportation leg for a saved trip itinerary.
/// Account-scoped through the owning SavedTrip.
/// </summary>
public class ItineraryLeg
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public Guid SavedTripId { get; set; }
    public int DayIndex { get; set; }
    public int Order { get; set; }

    public string? FromStopId { get; set; }
    public string? ToStopId { get; set; }
    public string FromName { get; set; } = string.Empty;
    public string ToName { get; set; } = string.Empty;

    /// <summary>Transport mode/type (e.g. Car, Bus, Flight, Walk, Transfer).</summary>
    public string Mode { get; set; } = "drive";
    public string? Name { get; set; }

    public double? DistanceKm { get; set; }
    public double? DurationMinutes { get; set; }
    public decimal? EstimatedPrice { get; set; }
    public string? Currency { get; set; }
    public string? Provider { get; set; }
    public bool Estimated { get; set; }
    public string? Geometry { get; set; }
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
