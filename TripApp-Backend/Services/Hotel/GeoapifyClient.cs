using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Polly;
using Polly.Retry;
using TripApp_Backend.Configuration;
using TripApp_Backend.Models;

namespace TripApp_Backend.Services;

public class GeoapifyClient : IGeoapifyClient
{
    private static readonly string[] Categories =
    [
        "accommodation.hotel",
        "accommodation.hostel",
        "accommodation.guest_house",
        "accommodation.motel",
        "accommodation.apartment",
        "accommodation.chalet"
    ];

    private static readonly string CategoriesKey = string.Join(",", Categories);

    private static readonly HashSet<string> LodgingTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "hotel", "guest_house", "hostel", "motel", "apartment", "chalet"
    };

    private static readonly ConcurrentDictionary<string, SemaphoreSlim> Locks = new(StringComparer.Ordinal);
    private static readonly object CounterLock = new();
    private static int _dailyRequestCount;
    private static DateOnly _dailyCountDateUtc = DateOnly.FromDateTime(DateTime.UtcNow);
    private const int DailyLimit = 2800; // below 3,000 credits/day free quota

    private static readonly RateLimiter RateLimiter = new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions
    {
        PermitLimit = 5,
        Window = TimeSpan.FromSeconds(1),
        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
        QueueLimit = 10,
        AutoReplenishment = true
    });

    private static readonly AsyncRetryPolicy<HttpResponseMessage> RetryPolicy =
        Policy<HttpResponseMessage>
            .Handle<HttpRequestException>()
            .Or<TaskCanceledException>(ex => !ex.CancellationToken.IsCancellationRequested) // timeout
            .OrResult(r => (int)r.StatusCode >= 500) // transient server errors only
            .WaitAndRetryAsync(2, attempt => TimeSpan.FromMilliseconds(200 * Math.Pow(2, attempt - 1)));

    private readonly HttpClient _httpClient;
    private readonly GeoapifyOptions _options;
    private readonly IMemoryCache _cache;
    private readonly ILogger<GeoapifyClient> _logger;

    public GeoapifyClient(HttpClient httpClient, IOptions<GeoapifyOptions> options, IMemoryCache cache, ILogger<GeoapifyClient> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _cache = cache;
        _logger = logger;
    }

    public async Task<GeoapifyGeocodeResult?> GeocodeAsync(string text, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        if (string.IsNullOrWhiteSpace(_options.ApiKey)) return null;
        if (!TryReserveDailyRequest())
        {
            _logger.LogWarning("hotel_search provider=geoapify operation=geocode skipped reason=daily_limit");
            return null;
        }

        var url = $"/v1/geocode/search?text={Uri.EscapeDataString(text)}&limit=1&format=json&apiKey={Uri.EscapeDataString(_options.ApiKey)}";
        using var lease = await RateLimiter.AcquireAsync(1, ct);
        if (!lease.IsAcquired)
        {
            _logger.LogWarning("hotel_search provider=geoapify operation=geocode skipped reason=rate_limited");
            return null;
        }

        using var response = await RetryPolicy.ExecuteAsync(() => _httpClient.GetAsync(url, ct));
        if (!response.IsSuccessStatusCode)
        {
            LogStatus("geocode", response.StatusCode);
            return null;
        }

        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

        // format=json returns { results: [ { lat, lon, formatted, ... } ] }
        if (doc.RootElement.TryGetProperty("results", out var results) && results.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in results.EnumerateArray())
            {
                if (TryGetDouble(item, "lat", out var lat) && TryGetDouble(item, "lon", out var lon))
                {
                    var formatted = GetString(item, "formatted");
                    return new GeoapifyGeocodeResult(lat, lon, formatted);
                }
            }
        }

        // Fallback: GeoJSON shape
        if (doc.RootElement.TryGetProperty("features", out var features) && features.ValueKind == JsonValueKind.Array)
        {
            foreach (var feature in features.EnumerateArray())
            {
                if (!feature.TryGetProperty("properties", out var props)) continue;
                if (TryGetDouble(props, "lat", out var lat) && TryGetDouble(props, "lon", out var lon))
                {
                    return new GeoapifyGeocodeResult(lat, lon, GetString(props, "formatted"));
                }
            }
        }

        return null;
    }

    public async Task<List<Hotel>> SearchHotelsAsync(double lat, double lon, int radiusMeters = 5000, int limit = 40, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey))
            throw new GeoapifyUnavailableException("Geoapify API key is not configured.");

        var cacheKey = BuildCacheKey(lat, lon, radiusMeters, limit);
        if (_cache.TryGetValue(cacheKey, out List<Hotel>? cached) && cached != null)
        {
            _logger.LogInformation("hotel_search provider=geoapify cache_hit=true results={ResultCount}", cached.Count);
            return cached.Select(CloneHotel).ToList();
        }

        var gate = Locks.GetOrAdd(cacheKey, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(ct);
        try
        {
            if (_cache.TryGetValue(cacheKey, out cached) && cached != null)
            {
                _logger.LogInformation("hotel_search provider=geoapify cache_hit=true results={ResultCount} after_lock=true", cached.Count);
                return cached.Select(CloneHotel).ToList();
            }

            if (!TryReserveDailyRequest())
            {
                _logger.LogWarning("hotel_search provider=geoapify operation=places skipped reason=daily_limit");
                throw new GeoapifyUnavailableException("Geoapify daily request limit reached.");
            }

            using var lease = await RateLimiter.AcquireAsync(1, ct);
            if (!lease.IsAcquired)
                throw new GeoapifyUnavailableException("Geoapify rate limiter did not acquire a permit.");

            var filter = $"circle:{lon.ToString(CultureInfo.InvariantCulture)},{lat.ToString(CultureInfo.InvariantCulture)},{radiusMeters}";
            var bias = $"proximity:{lon.ToString(CultureInfo.InvariantCulture)},{lat.ToString(CultureInfo.InvariantCulture)}";
            var url = $"/v2/places?categories={Uri.EscapeDataString(CategoriesKey)}&filter={Uri.EscapeDataString(filter)}&bias={Uri.EscapeDataString(bias)}&limit={limit}&apiKey={Uri.EscapeDataString(_options.ApiKey)}";

            using var response = await RetryPolicy.ExecuteAsync(() => _httpClient.GetAsync(url, ct));
            if (!response.IsSuccessStatusCode)
            {
                LogStatus("places", response.StatusCode);
                throw new GeoapifyUnavailableException($"Geoapify places request failed with status {(int)response.StatusCode}.");
            }

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            var hotels = ParsePlaces(doc, lat, lon);

            // Do not cache empty or error results.
            if (hotels.Count > 0)
            {
                _cache.Set(cacheKey, hotels.Select(CloneHotel).ToList(), TimeSpan.FromDays(7));
            }

            return hotels;
        }
        finally
        {
            gate.Release();
        }
    }

    internal static string BuildCacheKey(double lat, double lon, int radiusMeters, int limit)
    {
        var latKey = Math.Round(lat, 2).ToString("F2", CultureInfo.InvariantCulture);
        var lonKey = Math.Round(lon, 2).ToString("F2", CultureInfo.InvariantCulture);
        return $"geoapify:hotels:{latKey}:{lonKey}:{radiusMeters}:{limit}:{CategoriesKey}";
    }

    internal static bool TryReserveDailyRequest(DateTime? utcNow = null)
    {
        var now = utcNow ?? DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        lock (CounterLock)
        {
            if (today != _dailyCountDateUtc)
            {
                _dailyCountDateUtc = today;
                _dailyRequestCount = 0;
            }

            if (_dailyRequestCount >= DailyLimit)
                return false;

            _dailyRequestCount++;
            return true;
        }
    }

    internal static void ResetDailyCounterForTests()
    {
        lock (CounterLock)
        {
            _dailyRequestCount = 0;
            _dailyCountDateUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        }
    }

    private static Hotel CloneHotel(Hotel h) => new()
    {
        Id = h.Id,
        Name = h.Name,
        Address = h.Address,
        Latitude = h.Latitude,
        Longitude = h.Longitude,
        DistanceKm = h.DistanceKm,
        Stars = h.Stars,
        Website = h.Website,
        Phone = h.Phone,
        Type = h.Type,
        ImageUrl = h.ImageUrl,
        EstimatedPricePerNight = h.EstimatedPricePerNight
    };

    internal static List<Hotel> ParsePlaces(JsonDocument doc, double originLat, double originLon)
    {
        var hotels = new List<Hotel>();
        if (!doc.RootElement.TryGetProperty("features", out var features) || features.ValueKind != JsonValueKind.Array)
            return hotels;

        foreach (var feature in features.EnumerateArray())
        {
            if (!feature.TryGetProperty("properties", out var props) || props.ValueKind != JsonValueKind.Object)
                continue;

            var name = GetString(props, "name");
            if (string.IsNullOrWhiteSpace(name))
                continue;

            if (!TryGetCoordinates(feature, props, out var latitude, out var longitude))
                continue;

            var address = GetString(props, "formatted") ?? GetString(props, "address_line2");
            var type = MapCategory(props);
            var distance = CalculateDistanceKm(originLat, originLon, latitude, longitude);
            var id = GetStableId(props);

            hotels.Add(new Hotel
            {
                Id = id,
                Name = name.Trim(),
                Address = string.IsNullOrWhiteSpace(address) ? null : address,
                Latitude = latitude,
                Longitude = longitude,
                DistanceKm = Math.Round(distance, 2),
                Stars = null,
                Website = GetString(props, "website") ?? GetString(props, "contact:website"),
                Phone = GetString(props, "contact:phone") ?? GetString(props, "phone"),
                Type = type,
                EstimatedPricePerNight = null
            });
        }

        return hotels;
    }

    private static string? MapCategory(JsonElement props)
    {
        if (!props.TryGetProperty("categories", out var categories) || categories.ValueKind != JsonValueKind.Array)
            return null;

        // Prefer the most specific accommodation.* category.
        string? fallback = null;
        foreach (var catEl in categories.EnumerateArray())
        {
            var cat = catEl.GetString();
            if (string.IsNullOrWhiteSpace(cat)) continue;
            if (cat.StartsWith("accommodation.", StringComparison.OrdinalIgnoreCase))
            {
                var value = cat["accommodation.".Length..];
                if (LodgingTypes.Contains(value))
                    return value;
                fallback ??= value;
            }
        }

        return fallback;
    }

    private static bool TryGetCoordinates(JsonElement feature, JsonElement props, out double latitude, out double longitude)
    {
        if (TryGetDouble(props, "lat", out latitude) && TryGetDouble(props, "lon", out longitude))
            return true;

        latitude = 0;
        longitude = 0;
        if (!feature.TryGetProperty("geometry", out var geometry) || geometry.ValueKind != JsonValueKind.Object)
            return false;
        if (!geometry.TryGetProperty("coordinates", out var coords) || coords.ValueKind != JsonValueKind.Array || coords.GetArrayLength() < 2)
            return false;
        if (!coords[0].TryGetDouble(out var lon) || !coords[1].TryGetDouble(out var lat))
            return false;
        latitude = lat;
        longitude = lon;
        return true;
    }

    private static long GetStableId(JsonElement props)
    {
        var placeId = GetString(props, "place_id");
        if (string.IsNullOrWhiteSpace(placeId)) return 0;

        // Deterministic positive long from place_id for dedupe/identity.
        unchecked
        {
            ulong hash = 1469598103934665603;
            foreach (var c in placeId)
            {
                hash ^= c;
                hash *= 1099511628211;
            }
            return (long)(hash & 0x7FFFFFFFFFFFFFFF);
        }
    }

    private static string? GetString(JsonElement obj, string key)
    {
        if (obj.ValueKind != JsonValueKind.Object) return null;
        return obj.TryGetProperty(key, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;
    }

    private static bool TryGetDouble(JsonElement obj, string key, out double value)
    {
        value = 0;
        if (obj.ValueKind != JsonValueKind.Object || !obj.TryGetProperty(key, out var el)) return false;
        if (el.ValueKind == JsonValueKind.Number) return el.TryGetDouble(out value);
        if (el.ValueKind == JsonValueKind.String)
            return double.TryParse(el.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out value);
        return false;
    }

    private static double CalculateDistanceKm(double lat1, double lon1, double lat2, double lon2)
    {
        const double earthRadius = 6371;
        var dLat = DegreesToRadians(lat2 - lat1);
        var dLon = DegreesToRadians(lon2 - lon1);
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(DegreesToRadians(lat1)) * Math.Cos(DegreesToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return earthRadius * c;
    }

    private static double DegreesToRadians(double degrees) => degrees * Math.PI / 180;

    private void LogStatus(string operation, HttpStatusCode status)
    {
        _logger.LogWarning("hotel_search provider=geoapify operation={Operation} success=false statusCode={StatusCode}", operation, (int)status);
    }

    public async Task<GeoapifyHealthResult> CheckHealthAsync(CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            return new GeoapifyHealthResult(false, null, "Geoapify API key is missing (set Geoapify:ApiKey or Geoapify__ApiKey).", null, null, null);
        }

        if (!TryReserveDailyRequest())
        {
            return new GeoapifyHealthResult(false, null, "Geoapify daily request limit reached locally; health call skipped to protect quota.", null, null, null);
        }

        try
        {
            using var lease = await RateLimiter.AcquireAsync(1, ct);
            if (!lease.IsAcquired)
                return new GeoapifyHealthResult(false, null, "Geoapify rate limiter did not acquire a permit.", null, null, null);

            var url = $"/v1/geocode/search?text={Uri.EscapeDataString("Kathmandu")}&limit=1&format=json&apiKey={Uri.EscapeDataString(_options.ApiKey)}";
            using var response = await _httpClient.GetAsync(url, ct);
            var status = (int)response.StatusCode;

            if (!response.IsSuccessStatusCode)
            {
                return new GeoapifyHealthResult(false, status, $"Geoapify geocode health check failed with HTTP {status}.", null, null, null);
            }

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

            if (doc.RootElement.TryGetProperty("results", out var results) && results.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in results.EnumerateArray())
                {
                    if (TryGetDouble(item, "lat", out var lat) && TryGetDouble(item, "lon", out var lon))
                    {
                        return new GeoapifyHealthResult(true, status, "Geoapify geocode request succeeded.", lat, lon, GetString(item, "formatted"));
                    }
                }
            }

            return new GeoapifyHealthResult(false, status, "Geoapify responded but no geocode result was returned.", null, null, null);
        }
        catch (TaskCanceledException)
        {
            return new GeoapifyHealthResult(false, null, "Geoapify health check timed out.", null, null, null);
        }
        catch (Exception ex)
        {
            return new GeoapifyHealthResult(false, null, $"Geoapify health check failed: {ex.GetType().Name}.", null, null, null);
        }
    }
}

public class GeoapifyUnavailableException : Exception
{
    public GeoapifyUnavailableException(string message, Exception? innerException = null) : base(message, innerException) { }
}
