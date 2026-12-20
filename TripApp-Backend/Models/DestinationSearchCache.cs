namespace TripApp_Backend.Models;

public class DestinationSearchCache
{
    public string CacheKey { get; set; } = string.Empty;

    /// <summary>Original normalized search term (for debugging/admin).</summary>
    public string Query { get; set; } = string.Empty;

    public string PayloadJson { get; set; } = string.Empty;

    public DateTime FetchedAtUtc { get; set; }
}
