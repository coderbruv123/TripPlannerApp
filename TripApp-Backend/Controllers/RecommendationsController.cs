using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripApp_Backend.Data;
using TripApp_Backend.Models;

namespace TripApp_Backend.Controllers;

/// <summary>
/// Travel recommendations. Anyone can read published entries; only
/// administrators can list drafts or change anything.
/// </summary>
[ApiController]
[Route("api/recommendations")]
public class RecommendationsController : ControllerBase
{
    /// <summary>The categories the admin UI offers. Keep in sync with the web app.</summary>
    public static readonly string[] Categories =
    [
        "Attractions",
        "Restaurants",
        "Hotels",
        "Activities",
        "Experiences",
        "Travel Tips"
    ];

    private readonly ApplicationDbContext _db;

    public RecommendationsController(ApplicationDbContext db)
    {
        _db = db;
    }

    // GET api/recommendations?category=Hotels
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<List<Recommendation>>> GetPublished(
        [FromQuery] string? category,
        CancellationToken ct)
    {
        var query = _db.Recommendations
            .AsNoTracking()
            .Where(r => r.Status == Recommendation.Published);

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(r => r.Category == category);
        }

        var items = await query
            .OrderByDescending(r => r.UpdatedAt)
            .ToListAsync(ct);

        return Ok(items);
    }

    // GET api/recommendations/all  (drafts included)
    [HttpGet("all")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<ActionResult<List<Recommendation>>> GetAll(CancellationToken ct)
    {
        var items = await _db.Recommendations
            .AsNoTracking()
            .OrderByDescending(r => r.UpdatedAt)
            .ToListAsync(ct);

        return Ok(items);
    }

    // POST api/recommendations
    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    public async Task<ActionResult<Recommendation>> Create(
        [FromBody] RecommendationUpsertDto dto,
        CancellationToken ct)
    {
        var error = Validate(dto);
        if (error is not null)
            return BadRequest(new { message = error });

        var entity = new Recommendation
        {
            CreatedAt = DateTime.UtcNow
        };

        Apply(entity, dto);
        _db.Recommendations.Add(entity);
        await _db.SaveChangesAsync(ct);

        return Ok(entity);
    }

    // PUT api/recommendations/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<ActionResult<Recommendation>> Update(
        Guid id,
        [FromBody] RecommendationUpsertDto dto,
        CancellationToken ct)
    {
        var error = Validate(dto);
        if (error is not null)
            return BadRequest(new { message = error });

        var entity = await _db.Recommendations.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (entity is null)
            return NotFound(new { message = "Recommendation not found." });

        Apply(entity, dto);
        await _db.SaveChangesAsync(ct);

        return Ok(entity);
    }

    // DELETE api/recommendations/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<ActionResult> Delete(Guid id, CancellationToken ct)
    {
        var entity = await _db.Recommendations.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (entity is null)
            return NotFound(new { message = "Recommendation not found." });

        _db.Recommendations.Remove(entity);
        await _db.SaveChangesAsync(ct);

        return NoContent();
    }

    private static string? Validate(RecommendationUpsertDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return "Name is required.";

        if (string.IsNullOrWhiteSpace(dto.Destination))
            return "Destination is required.";

        if (!Categories.Contains(dto.Category))
            return "Choose one of the listed categories.";

        if (dto.Status is not (Recommendation.Published or Recommendation.Draft))
            return "Status must be Published or Draft.";

        return null;
    }

    private static void Apply(Recommendation entity, RecommendationUpsertDto dto)
    {
        entity.Name = dto.Name.Trim();
        entity.Subtitle = (dto.Subtitle ?? "").Trim();
        entity.Category = dto.Category;
        entity.Destination = dto.Destination.Trim();
        entity.Rating = Math.Clamp(Math.Round(dto.Rating, 1), 0m, 5m);
        entity.ReviewCount = Math.Max(0, dto.ReviewCount);
        entity.Status = dto.Status;
        entity.ImageUrl = string.IsNullOrWhiteSpace(dto.ImageUrl) ? null : dto.ImageUrl.Trim();
        entity.UpdatedAt = DateTime.UtcNow;
    }
}

public sealed class RecommendationUpsertDto
{
    public string Name { get; set; } = "";

    public string? Subtitle { get; set; }

    public string Category { get; set; } = "";

    public string Destination { get; set; } = "";

    public decimal Rating { get; set; }

    public int ReviewCount { get; set; }

    public string Status { get; set; } = Recommendation.Draft;

    public string? ImageUrl { get; set; }
}
