using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using TripApp_Backend.Configuration;
using TripApp_Backend.Data;
using TripApp_Backend.Models;
using TripApp_Backend.Services;
using Xunit;

namespace TripApp_Backend.Tests;

public class HotelSearchTests
{
    [Fact]
    public void ParsePlaces_MapsGeoapifyFeatureToHotel()
    {
        const string json = """
        {
          "features": [
            {
              "properties": {
                "name": "Hotel Yak & Yeti",
                "formatted": "Hotel Yak & Yeti, Durbar Marg, Kathmandu 44600, Nepal",
                "address_line2": "Durbar Marg, Kathmandu 44600, Nepal",
                "lat": 27.7111,
                "lon": 85.3156,
                "categories": ["accommodation", "accommodation.hotel"],
                "place_id": "test-place-1",
                "website": "https://example.com",
                "contact:phone": "+977-1-4248999"
              },
              "geometry": { "type": "Point", "coordinates": [85.3156, 27.7111] }
            },
            {
              "properties": {
                "formatted": "No name place",
                "lat": 27.7,
                "lon": 85.3,
                "categories": ["accommodation.hotel"],
                "place_id": "test-place-2"
              },
              "geometry": { "type": "Point", "coordinates": [85.3, 27.7] }
            }
          ]
        }
        """;

        using var doc = JsonDocument.Parse(json);
        var hotels = GeoapifyClient.ParsePlaces(doc, 27.7172, 85.3240);

        var hotel = Assert.Single(hotels);
        Assert.Equal("Hotel Yak & Yeti", hotel.Name);
        Assert.Equal("Hotel Yak & Yeti, Durbar Marg, Kathmandu 44600, Nepal", hotel.Address);
        Assert.Equal(27.7111, hotel.Latitude);
        Assert.Equal(85.3156, hotel.Longitude);
        Assert.Equal("hotel", hotel.Type);
        Assert.Equal("https://example.com", hotel.Website);
        Assert.Equal("+977-1-4248999", hotel.Phone);
        Assert.True(hotel.Id != 0);
        Assert.True(hotel.DistanceKm >= 0);
    }

    [Fact]
    public async Task SearchHotelsAsync_FallsBackToOverpass_WhenGeoapifyFails()
    {
        var overpassJson = """
        {
          "elements": [
            {
              "type": "node",
              "id": 123,
              "lat": 27.71,
              "lon": 85.32,
              "tags": {
                "name": "Fallback Lodge",
                "tourism": "hotel",
                "addr:street": "Main Road",
                "addr:city": "Kathmandu"
              }
            }
          ]
        }
        """;

        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(overpassJson, Encoding.UTF8, "application/json")
        });
        var httpClient = new HttpClient(handler);

        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        await using var db = new ApplicationDbContext(options);

        var geoapify = new ThrowingGeoapifyClient();
        var health = new HotelProviderHealthRegistry();
        var logger = NullLogger<HotelService>.Instance;
        var service = new HotelService(httpClient, db, health, geoapify, logger);

        var result = await service.SearchHotelsAsync(new HotelSearchRequest
        {
            Latitude = 27.7172,
            Longitude = 85.3240,
            RadiusKm = 5,
            Limit = 10
        });

        var hotel = Assert.Single(result.Hotels);
        Assert.Equal("Fallback Lodge", hotel.Name);
        Assert.Equal("hotel", hotel.Type);
        Assert.Contains("fallback", result.Notice ?? string.Empty, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task GeoapifyClient_SearchHotelsAsync_UsesCache_OnRepeatedSearch()
    {
        GeoapifyClient.ResetDailyCounterForTests();

        var calls = 0;
        var handler = new StubHttpMessageHandler(_ =>
        {
            calls++;
            const string json = "{\"features\":[{\"properties\":{\"name\":\"Cached Hotel\",\"formatted\":\"Cached Hotel, Kathmandu\",\"lat\":27.7172,\"lon\":85.3240,\"categories\":[\"accommodation.hotel\"],\"place_id\":\"cache-test-1\"},\"geometry\":{\"type\":\"Point\",\"coordinates\":[85.3240,27.7172]}}]}";
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json")
            };
        });

        using var httpClient = new HttpClient(handler) { BaseAddress = new Uri("https://api.geoapify.com") };
        using var cache = new Microsoft.Extensions.Caching.Memory.MemoryCache(new Microsoft.Extensions.Caching.Memory.MemoryCacheOptions());
        var options = Options.Create(new GeoapifyOptions { ApiKey = "test-key" });
        var client = new GeoapifyClient(httpClient, options, cache, NullLogger<GeoapifyClient>.Instance);

        var first = await client.SearchHotelsAsync(27.7172, 85.3240, 5000, 20, CancellationToken.None);
        var second = await client.SearchHotelsAsync(27.7172, 85.3240, 5000, 20, CancellationToken.None);

        Assert.Equal(1, calls);
        Assert.Single(first);
        Assert.Single(second);
        Assert.Equal("Cached Hotel", second[0].Name);
    }

    [Fact]
    public async Task SearchHotelsAsync_FallsBackToOverpass_WhenGeoapifyReturnsZeroResults()
    {
        var overpassJson = """
        { "elements": [ { "type": "node", "id": 456, "lat": 27.71, "lon": 85.32, "tags": { "name": "Second Chance Hotel", "tourism": "guest_house" } } ] }
        """;

        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(overpassJson, Encoding.UTF8, "application/json")
        });
        var httpClient = new HttpClient(handler);

        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        await using var db = new ApplicationDbContext(options);

        var geoapify = new EmptyGeoapifyClient();
        var health = new HotelProviderHealthRegistry();
        var service = new HotelService(httpClient, db, health, geoapify, NullLogger<HotelService>.Instance);

        var result = await service.SearchHotelsAsync(new HotelSearchRequest
        {
            Latitude = 27.72,
            Longitude = 85.33,
            RadiusKm = 5,
            Limit = 10
        });

        Assert.Single(result.Hotels);
        Assert.Equal("Second Chance Hotel", result.Hotels[0].Name);
    }

    private sealed class StubHttpMessageHandler : HttpMessageHandler
    {
        private readonly Func<HttpRequestMessage, HttpResponseMessage> _handler;
        public StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> handler) => _handler = handler;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            => Task.FromResult(_handler(request));
    }

    private sealed class ThrowingGeoapifyClient : IGeoapifyClient
    {
        public Task<GeoapifyGeocodeResult?> GeocodeAsync(string text, CancellationToken ct) => Task.FromResult<GeoapifyGeocodeResult?>(null);
        public Task<List<Hotel>> SearchHotelsAsync(double lat, double lon, int radiusMeters = 5000, int limit = 40, CancellationToken ct = default)
            => throw new GeoapifyUnavailableException("Geoapify unavailable (test).");
        public Task<GeoapifyHealthResult> CheckHealthAsync(CancellationToken ct = default)
            => Task.FromResult(new GeoapifyHealthResult(false, null, "test", null, null, null));
    }

    private sealed class EmptyGeoapifyClient : IGeoapifyClient
    {
        public Task<GeoapifyGeocodeResult?> GeocodeAsync(string text, CancellationToken ct) => Task.FromResult<GeoapifyGeocodeResult?>(null);
        public Task<List<Hotel>> SearchHotelsAsync(double lat, double lon, int radiusMeters = 5000, int limit = 40, CancellationToken ct = default)
            => Task.FromResult(new List<Hotel>());
        public Task<GeoapifyHealthResult> CheckHealthAsync(CancellationToken ct = default)
            => Task.FromResult(new GeoapifyHealthResult(true, 200, "ok", 27.7, 85.3, "Kathmandu"));
    }
}
