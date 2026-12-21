
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using TripApp_Backend.Configuration;
using TripApp_Backend.Services;
using TripApp_Backend.Data;
using TripApp_Backend.Services.Auth;
using TripApp_Backend.Services.Admin;

var builder = WebApplication.CreateBuilder(args);

// Structured file logging (NFR-004). Path configurable via Logging:FilePath.
var logPath = builder.Configuration["Logging:FilePath"] ?? "logs/app.log";
builder.Logging.AddProvider(new TripApp_Backend.Services.FileLoggerProvider(logPath));

// Controllers
builder.Services.AddControllers();

// OpenAPI / Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Database — local dev runs on SQLite (no server to install); set
// Database:Provider=SqlServer (or Database__Provider env var) for SQL Server.
var databaseProvider =
    builder.Configuration["Database:Provider"] ?? "Sqlite";

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    if (databaseProvider.Equals("SqlServer", StringComparison.OrdinalIgnoreCase))
    {
        options.UseSqlServer(
            builder.Configuration.GetConnectionString("DefaultConnection")
        );
    }
    else
    {
        options.UseSqlite(
            builder.Configuration.GetConnectionString("Sqlite")
            ?? "Data Source=tripplanner.db"
        );
    }
});

// JWT service + settings
builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("Jwt"));
builder.Services.AddScoped<IJwtService, JwtService>();

var jwtSettings = builder.Configuration.GetSection("Jwt").Get<JwtSettings>()
    ?? throw new InvalidOperationException("JWT settings are missing.");

// Refuse to start with a blank or short signing key. An empty key would make
// every authenticated request fail with an opaque validation error.
if (string.IsNullOrWhiteSpace(jwtSettings.Key) || jwtSettings.Key.Length < 32)
{
    throw new InvalidOperationException(
        "Jwt:Key must be at least 32 characters. Set it in appsettings.Development.json for local work or the Jwt__Key environment variable in production.");
}

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings.Key)
            )
        };
    });

// Application services
builder.Services
    .AddHttpClient<IDestinationService, DestinationService>(client =>
    {
        // The service gives up at 8s itself; this is the outer safety net so a
        // stalled connection can never hang the city picker.
        client.Timeout = TimeSpan.FromSeconds(15);
    });
builder.Services.AddHttpClient<OpenRouteService>(client =>
{
    client.BaseAddress = new Uri("https://router.project-osrm.org/");
    client.Timeout = TimeSpan.FromSeconds(20);
    // OSRM's public demo rejects requests with an empty User-Agent (403).
    client.DefaultRequestHeaders.UserAgent.ParseAdd("TripPlannerApp/1.0");
});

builder.Services.AddScoped<ITripPlannerService, TripPlannerService>();
builder.Services.AddScoped<IRouteRankingService, RouteRankingService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddHttpClient<IAirportLookupService, AirportLookupService>();
builder.Services.AddScoped<IFlightService, FlightService>();
builder.Services.AddScoped<IAdminService,AdminService>();
builder.Services.AddScoped<ISavedTripService, SavedTripService>();
builder.Services.AddScoped<ITripItineraryService, ItineraryService>();
builder.Services.AddScoped<IBudgetService, BudgetService>();
builder.Services.AddMemoryCache();
builder.Services.Configure<GeoapifyOptions>(builder.Configuration.GetSection("Geoapify"));
builder.Services.AddHttpClient<IGeoapifyClient, GeoapifyClient>(client =>
{
    client.BaseAddress = new Uri("https://api.geoapify.com");
    client.Timeout = TimeSpan.FromSeconds(10);
});
builder.Services.AddSingleton<HotelProviderHealthRegistry>();
builder.Services.AddHttpClient<IHotelService, HotelService>();
builder.Services.AddHostedService<HotelCachePrewarmService>();
// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactPolicy", policy =>
    {
        // Dev: allow any origin so Expo Go/tunnels/physical devices work without CORS friction.
        // Production should restrict origins explicitly.
        if (builder.Environment.IsDevelopment())
        {
            policy.SetIsOriginAllowed(_ => true)
                .AllowAnyHeader()
                .AllowAnyMethod();
            return;
        }

        // Dev origins: loopback on any port (vite picks 5173/5174/4173) plus
        // the machine's own LAN address, so opening the site as 127.0.0.1 or
        // from a phone doesn't fail with an opaque "Unable to sign in".
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri))
                {
                    return false;
                }

                var host = uri.Host;

                return host is "localhost" or "127.0.0.1" or "::1"
                    || host.StartsWith("192.168.")
                    || host.StartsWith("10.")
                    || System.Net.IPAddress.TryParse(host, out var address)
                       && address.IsIPv4MappedToIPv6 == false
                       && System.Net.IPAddress.IsLoopback(address);
            })
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Authorization
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy =>
        policy.RequireRole(
            UserRole.Admin.ToString(),
            UserRole.SuperAdmin.ToString()));

    options.AddPolicy("SuperAdminOnly", policy =>
        policy.RequireRole(UserRole.SuperAdmin.ToString()));
});

var app = builder.Build();

var geoapifyApiKey = app.Configuration["Geoapify:ApiKey"];
if (string.IsNullOrWhiteSpace(geoapifyApiKey))
{
    app.Logger.LogWarning(
        "Geoapify API key is missing. Set Geoapify:ApiKey via user-secrets in development (dotnet user-secrets set \"Geoapify:ApiKey\" \"<key>\") or Geoapify__ApiKey environment variable in production. Hotel search will fall back to Overpass/Photon/Nominatim.");
}
else
{
    app.Logger.LogInformation("Geoapify API key is configured (Geoapify:ApiKey). Geoapify is primary hotel source.");
}

// Create the schema (SQLite: from the models; SQL Server: from migrations)
// and make sure the seeded super admin exists.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

    if (db.Database.IsSqlite())
    {
        db.Database.EnsureCreated();

        // EnsureCreated only builds the schema for a brand-new file. Older dev
        // databases already exist, so add the budget table idempotently here.
        db.Database.ExecuteSqlRaw("""
            CREATE TABLE IF NOT EXISTS "BudgetBreakdown" (
                "SavedTripId" TEXT NOT NULL,
                "Category" TEXT NOT NULL,
                "Amount" TEXT NOT NULL,
                CONSTRAINT "PK_BudgetBreakdown" PRIMARY KEY ("SavedTripId", "Category"),
                CONSTRAINT "FK_BudgetBreakdown_SavedTrips_SavedTripId"
                    FOREIGN KEY ("SavedTripId") REFERENCES "SavedTrips" ("Id") ON DELETE CASCADE
            );
            """);

        db.Database.ExecuteSqlRaw("""
            CREATE TABLE IF NOT EXISTS "HotelSearchCache" (
                "CacheKey" TEXT NOT NULL CONSTRAINT "PK_HotelSearchCache" PRIMARY KEY,
                "PayloadJson" TEXT NOT NULL,
                "FetchedAtUtc" TEXT NOT NULL,
                "Source" TEXT NULL
            );
            """);

        db.Database.ExecuteSqlRaw("""
            CREATE TABLE IF NOT EXISTS "Recommendations" (
                "Id" TEXT NOT NULL CONSTRAINT "PK_Recommendations" PRIMARY KEY,
                "Name" TEXT NOT NULL,
                "Subtitle" TEXT NOT NULL,
                "Category" TEXT NOT NULL,
                "Destination" TEXT NOT NULL,
                "Rating" TEXT NOT NULL,
                "ReviewCount" INTEGER NOT NULL,
                "Status" TEXT NOT NULL,
                "ImageUrl" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NOT NULL
            );
            """);

        db.Database.ExecuteSqlRaw("""
            CREATE TABLE IF NOT EXISTS "ItineraryLegs" (
                "Id" TEXT NOT NULL CONSTRAINT "PK_ItineraryLegs" PRIMARY KEY,
                "SavedTripId" TEXT NOT NULL,
                "DayIndex" INTEGER NOT NULL,
                "Order" INTEGER NOT NULL,
                "FromStopId" TEXT NULL,
                "ToStopId" TEXT NULL,
                "FromName" TEXT NOT NULL,
                "ToName" TEXT NOT NULL,
                "Mode" TEXT NOT NULL,
                "Name" TEXT NULL,
                "DistanceKm" REAL NULL,
                "DurationMinutes" REAL NULL,
                "EstimatedPrice" TEXT NULL,
                "Currency" TEXT NULL,
                "Provider" TEXT NULL,
                "Estimated" INTEGER NOT NULL,
                "Geometry" TEXT NULL,
                "Notes" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NOT NULL,
                CONSTRAINT "FK_ItineraryLegs_SavedTrips_SavedTripId" FOREIGN KEY ("SavedTripId") REFERENCES "SavedTrips" ("Id") ON DELETE CASCADE
            );
            """);
        db.Database.ExecuteSqlRaw("""
            CREATE INDEX IF NOT EXISTS "IX_ItineraryLegs_SavedTripId_DayIndex_Order"
            ON "ItineraryLegs" ("SavedTripId", "DayIndex", "Order");
            """);

        db.Database.ExecuteSqlRaw("""
            CREATE TABLE IF NOT EXISTS "ItineraryRouteSegments" (
                "Id" TEXT NOT NULL CONSTRAINT "PK_ItineraryRouteSegments" PRIMARY KEY,
                "SavedTripId" TEXT NOT NULL,
                "DayIndex" INTEGER NOT NULL,
                "Order" INTEGER NOT NULL,
                "LegId" TEXT NULL,
                "Type" TEXT NOT NULL,
                "Name" TEXT NULL,
                "FromName" TEXT NULL,
                "ToName" TEXT NULL,
                "DistanceKm" REAL NULL,
                "DurationMinutes" REAL NULL,
                "Geometry" TEXT NULL,
                "Message" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NOT NULL,
                CONSTRAINT "FK_ItineraryRouteSegments_SavedTrips_SavedTripId" FOREIGN KEY ("SavedTripId") REFERENCES "SavedTrips" ("Id") ON DELETE CASCADE
            );
            """);
        db.Database.ExecuteSqlRaw("""
            CREATE INDEX IF NOT EXISTS "IX_ItineraryRouteSegments_SavedTripId_DayIndex_Order"
            ON "ItineraryRouteSegments" ("SavedTripId", "DayIndex", "Order");
            """);
        db.Database.ExecuteSqlRaw("""
            CREATE INDEX IF NOT EXISTS "IX_ItineraryRouteSegments_LegId"
            ON "ItineraryRouteSegments" ("LegId");
            """);
    }
    else
    {
        db.Database.Migrate();
    }

    await DbSeeder.SeedAsync(scope.ServiceProvider, app.Logger);
}

// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI();
}
else
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

// Optional hard block for credential-bearing auth endpoints over plain HTTP.
// Enable in production via Security:RequireHttpsForAuth=true.
var requireHttpsForAuth = app.Configuration.GetValue<bool>("Security:RequireHttpsForAuth");
app.Use(async (context, next) =>
{
    if (requireHttpsForAuth && !context.Request.IsHttps)
    {
        var path = context.Request.Path;
        if (path.StartsWithSegments("/api/auth"))
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsJsonAsync(new
            {
                error = "HTTPS is required for authentication endpoints."
            });
            return;
        }
    }

    await next();
});

// Structured request/error logging (NFR-004)
app.Use(async (context, next) =>
{
    var sw = System.Diagnostics.Stopwatch.StartNew();
    try
    {
        await next();
        sw.Stop();
        app.Logger.LogInformation("http_request {method} {path} {status} {elapsedMs}",
            context.Request.Method, context.Request.Path.Value, context.Response.StatusCode, sw.ElapsedMilliseconds);
    }
    catch (Exception ex)
    {
        sw.Stop();
        app.Logger.LogError(ex, "http_request_error {method} {path} {elapsedMs}",
            context.Request.Method, context.Request.Path.Value, sw.ElapsedMilliseconds);
        throw;
    }
});

app.UseCors("ReactPolicy");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// NFR-004 health endpoint (checks DB + app)
app.MapGet("/health", async (TripApp_Backend.Data.ApplicationDbContext db) =>
{
    var dbOk = false;
    string? dbError = null;
    try
    {
        dbOk = await db.Database.CanConnectAsync();
    }
    catch (Exception ex)
    {
        dbError = ex.Message;
    }

    var healthy = dbOk;
    return Results.Json(new
    {
        status = healthy ? "UP" : "DOWN",
        app = "UP",
        db = dbOk ? "UP" : "DOWN",
        dbError,
        ts = DateTime.UtcNow.ToString("o")
    }, statusCode: healthy ? 200 : 503);
});

app.Run();

