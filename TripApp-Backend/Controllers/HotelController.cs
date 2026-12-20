using Microsoft.AspNetCore.Mvc;
using TripApp_Backend.Models;
using TripApp_Backend.Services;

namespace TripApp_Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HotelsController : ControllerBase
{
    private readonly IHotelService _hotelService;
    private readonly IGeoapifyClient _geoapify;
    private readonly ILogger<HotelsController> _logger;
    private readonly IHostEnvironment _env;

    public HotelsController(IHotelService hotelService, IGeoapifyClient geoapify, ILogger<HotelsController> logger, IHostEnvironment env)
    {
        _hotelService = hotelService;
        _geoapify = geoapify;
        _logger = logger;
        _env = env;
    }

    /// <summary>
    /// Search hotels/stays. Supports lat/lon/radius(meters)/limit or q=city name (geocoded first).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Get(
        [FromQuery] double? lat,
        [FromQuery] double? lon,
        [FromQuery] int radius = 5000,
        [FromQuery] int limit = 20,
        [FromQuery] string? q = null,
        CancellationToken ct = default)
    {
        double? resolvedLat = lat;
        double? resolvedLon = lon;

        if ((!resolvedLat.HasValue || !resolvedLon.HasValue) && !string.IsNullOrWhiteSpace(q))
        {
            // Primary geocode via Geoapify; if unavailable, let service handle q/coords resolution fallback.
            var geocoded = await _geoapify.GeocodeAsync(q, ct);
            if (geocoded != null)
            {
                resolvedLat = geocoded.Latitude;
                resolvedLon = geocoded.Longitude;
            }
        }

        if ((!resolvedLat.HasValue || !resolvedLon.HasValue) && string.IsNullOrWhiteSpace(q))
        {
            return Problem(
                title: "Invalid request",
                detail: "Provide lat/lon or a geocodable q parameter.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        if (resolvedLat.HasValue && (resolvedLat.Value < -90 || resolvedLat.Value > 90))
            return Problem(title: "Invalid latitude", detail: "Latitude must be between -90 and 90.", statusCode: StatusCodes.Status400BadRequest);

        if (resolvedLon.HasValue && (resolvedLon.Value < -180 || resolvedLon.Value > 180))
            return Problem(title: "Invalid longitude", detail: "Longitude must be between -180 and 180.", statusCode: StatusCodes.Status400BadRequest);

        if (radius < 1 || radius > 20000)
            return Problem(title: "Invalid radius", detail: "Radius must be between 1 and 20000 meters.", statusCode: StatusCodes.Status400BadRequest);

        if (limit < 1 || limit > 50)
            return Problem(title: "Invalid limit", detail: "Limit must be between 1 and 50.", statusCode: StatusCodes.Status400BadRequest);

        var request = new HotelSearchRequest
        {
            Latitude = resolvedLat ?? 0,
            Longitude = resolvedLon ?? 0,
            RadiusKm = Math.Max(1, (int)Math.Ceiling(radius / 1000.0)),
            Limit = limit,
            Q = q
        };

        try
        {
            var result = await _hotelService.SearchHotelsAsync(request);
            SetSourceHeader(result.Source);
            _logger.LogInformation("hotel_search_request endpoint=/api/hotels source={Source} results={ResultCount} q={HasQuery}", result.Source ?? "unknown", result.Hotels.Count, !string.IsNullOrWhiteSpace(q));
            return Ok(result);
        }
        catch (HotelSearchUnavailableException ex)
        {
            Response.Headers["X-Hotel-Source"] = "none";
            _logger.LogWarning("hotel_search_request endpoint=/api/hotels source=none results=0 reason=unavailable");
            return Ok(new HotelSearchResult
            {
                Hotels = [],
                Notice = ex.Message,
                Stale = false,
                Source = "none"
            });
        }
        catch (ArgumentException ex)
        {
            return Problem(title: "Invalid request", detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "hotel_search_request endpoint=/api/hotels failed");
            return Problem(title: "Hotel search failed", detail: ex.Message, statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    /// <summary>
    /// Dev-only health check: makes one real Geoapify geocode call for "Kathmandu".
    /// Does not expose the API key.
    /// </summary>
    [HttpGet("health/geoapify")]
    public async Task<IActionResult> GeoapifyHealth(CancellationToken ct)
    {
        if (!_env.IsDevelopment())
            return NotFound();

        var result = await _geoapify.CheckHealthAsync(ct);
        return Ok(new
        {
            provider = "geoapify",
            success = result.Success,
            httpStatus = result.HttpStatus,
            message = result.Message,
            query = "Kathmandu",
            latitude = result.Latitude,
            longitude = result.Longitude,
            formatted = result.Formatted,
            notes = "Credits/quota are tracked by Geoapify dashboard; this endpoint only reports live request outcome."
        });
    }

    // Backward-compatible endpoint used by existing web/mobile clients.
    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] HotelSearchRequest request)
    {
        if (request.Latitude == 0 && request.Longitude == 0 && string.IsNullOrWhiteSpace(request.Q))
        {
            return BadRequest(new
            {
                hotels = Array.Empty<Hotel>(),
                notice = "Valid latitude and longitude are required.",
                stale = false,
                source = "none"
            });
        }

        try
        {
            var result = await _hotelService.SearchHotelsAsync(request);
            SetSourceHeader(result.Source);
            _logger.LogInformation("hotel_search_request endpoint=/api/hotels/search source={Source} results={ResultCount}", result.Source ?? "unknown", result.Hotels.Count);
            return Ok(result);
        }
        catch (HotelSearchUnavailableException ex)
        {
            Response.Headers["X-Hotel-Source"] = "none";
            _logger.LogWarning("hotel_search_request endpoint=/api/hotels/search source=none results=0 reason=unavailable");
            return Ok(new HotelSearchResult
            {
                Hotels = [],
                Notice = ex.Message,
                Stale = false,
                Source = "none"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "hotel_search_request endpoint=/api/hotels/search failed");
            return StatusCode(500, new HotelSearchResult
            {
                Hotels = [],
                Notice = $"Unable to search hotels: {ex.Message}",
                Stale = false,
                Source = "none"
            });
        }
    }

    private void SetSourceHeader(string? source)
    {
        if (!string.IsNullOrWhiteSpace(source))
            Response.Headers["X-Hotel-Source"] = source;
    }
}
