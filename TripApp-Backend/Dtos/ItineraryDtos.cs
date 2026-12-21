namespace TripApp_Backend.Dtos;

/// <summary>
/// Inbound shape for upserting / adding a single itinerary stop.
/// </summary>
public class ItineraryStopUpsertDto
{
    public string Id { get; set; } = string.Empty;

    public int DayIndex { get; set; }
    public int Order { get; set; }

    public string Name { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }

    public string Kind { get; set; } = "place";

    public string? PlannedStart { get; set; }
    public string? PlannedEnd { get; set; }
    public string? OpeningHours { get; set; }
    public string? Notes { get; set; }
}

/// <summary>
/// Outbound shape used by the controller GET endpoints (trimmed to the
/// frontend's needs). <see cref="ItineraryStop"/> itself is returned for the
/// upsert paths so the controller can map cleanly.
/// </summary>
public class ItineraryStopListDto
{
    public required string Id { get; set; }
    public int DayIndex { get; set; }
    public int Order { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string Kind { get; set; } = "place";
    public string? PlannedStart { get; set; }
    public string? PlannedEnd { get; set; }
    public string? OpeningHours { get; set; }
    public string? Notes { get; set; }
}

/// <summary>
/// Request body for reordering stops within a day.
/// </summary>
public class ItineraryReorderDto
{
    public required string[] OrderedIds { get; set; } = [];
}

/// <summary>
/// A computed travel leg between two consecutive stops in one day. Routing
/// failures are reported on the wire (available=false + reason) so the client
/// can show a graceful fallback instead of an error page.
/// </summary>
public class ItineraryLegDto
{
    public required string FromStopId { get; set; }

    public required string ToStopId { get; set; }

    /// <summary>Routed distance, or straight-line estimate when unavailable.</summary>
    public double? DistanceKm { get; set; }

    /// <summary>Null when routing is unavailable: no fabricated travel time.</summary>
    public double? DurationMinutes { get; set; }

    public string Mode { get; set; } = "walking";

    /// <summary>True when distance is a straight-line fallback, not a route.</summary>
    public bool Estimated { get; set; }

    public bool Available { get; set; }

    public string? Reason { get; set; }
}

public class ItineraryLegUpsertDto
{
    public string? Id { get; set; }
    public int DayIndex { get; set; }
    public int Order { get; set; }
    public string? FromStopId { get; set; }
    public string? ToStopId { get; set; }
    public string FromName { get; set; } = string.Empty;
    public string ToName { get; set; } = string.Empty;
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
}

public class ItineraryLegRecordDto : ItineraryLegUpsertDto
{
    public new string Id { get; set; } = string.Empty;
}

public class ItinerarySegmentUpsertDto
{
    public string? Id { get; set; }
    public int DayIndex { get; set; }
    public int Order { get; set; }
    public string? LegId { get; set; }
    public string Type { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? FromName { get; set; }
    public string? ToName { get; set; }
    public double? DistanceKm { get; set; }
    public double? DurationMinutes { get; set; }
    public string? Geometry { get; set; }
    public string? Message { get; set; }
}

public class ItinerarySegmentRecordDto : ItinerarySegmentUpsertDto
{
    public new string Id { get; set; } = string.Empty;
}

public class SavedTripItineraryPlanDto
{
    public List<ItineraryStopListDto> Stops { get; set; } = [];
    public List<ItineraryLegRecordDto> Legs { get; set; } = [];
    public List<ItinerarySegmentRecordDto> Segments { get; set; } = [];
}
