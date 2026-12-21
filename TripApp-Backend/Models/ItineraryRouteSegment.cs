namespace TripApp_Backend.Models;

/// <summary>
/// A persisted route segment for a saved trip itinerary (e.g. a flight leg,
/// transfer, or road segment). Account-scoped through the owning SavedTrip.
/// </summary>
public class ItineraryRouteSegment
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public Guid SavedTripId { get; set; }
    public int DayIndex { get; set; }
    public int Order { get; set; }

    /// <summary>Optional parent leg id.</summary>
    public string? LegId { get; set; }

    public string Type { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? FromName { get; set; }
    public string? ToName { get; set; }
    public double? DistanceKm { get; set; }
    public double? DurationMinutes { get; set; }
    public string? Geometry { get; set; }
    public string? Message { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
