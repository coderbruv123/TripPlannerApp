namespace TripApp_Backend.Models;

/// <summary>
/// A curated travel suggestion managed by administrators and shown to
/// travellers on the home page. Only <see cref="Published"/> rows are public.
/// </summary>
public class Recommendation
{
    public const string Published = "Published";
    public const string Draft = "Draft";

    public Guid Id { get; set; } = Guid.NewGuid();

    public string Name { get; set; } = "";

    public string Subtitle { get; set; } = "";

    public string Category { get; set; } = "";

    public string Destination { get; set; } = "";

    /// <summary>0 to 5, one decimal place.</summary>
    public decimal Rating { get; set; }

    public int ReviewCount { get; set; }

    /// <summary>"Published" or "Draft".</summary>
    public string Status { get; set; } = Draft;

    public string? ImageUrl { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
