using TripApp_Backend.Models;

namespace TripApp_Backend.Services;

public interface IGeoapifyClient
{
    Task<GeoapifyGeocodeResult?> GeocodeAsync(string text, CancellationToken ct);

    Task<List<Hotel>> SearchHotelsAsync(double lat, double lon, int radiusMeters = 5000, int limit = 40, CancellationToken ct = default);

    Task<GeoapifyHealthResult> CheckHealthAsync(CancellationToken ct = default);
}

public sealed record GeoapifyGeocodeResult(double Latitude, double Longitude, string? Formatted);

public sealed record GeoapifyHealthResult(
    bool Success,
    int? HttpStatus,
    string Message,
    double? Latitude,
    double? Longitude,
    string? Formatted);
