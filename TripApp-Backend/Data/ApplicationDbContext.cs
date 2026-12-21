using Microsoft.EntityFrameworkCore;
using TripApp_Backend.Models;

namespace TripApp_Backend.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<SavedTrip> SavedTrips => Set<SavedTrip>();

    public DbSet<ItineraryStop> ItineraryStops => Set<ItineraryStop>();

    public DbSet<ItineraryLeg> ItineraryLegs => Set<ItineraryLeg>();

    public DbSet<ItineraryRouteSegment> ItineraryRouteSegments => Set<ItineraryRouteSegment>();

    public DbSet<BudgetBreakdown> BudgetBreakdowns => Set<BudgetBreakdown>();

    public DbSet<HotelSearchCache> HotelSearchCaches => Set<HotelSearchCache>();

    public DbSet<DestinationSearchCache> DestinationSearchCaches => Set<DestinationSearchCache>();

    public DbSet<Recommendation> Recommendations => Set<Recommendation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.Property(x => x.Role)
                .HasConversion<int>()
                .HasDefaultValue(UserRole.User);

            entity.HasIndex(x => x.Email)
                .IsUnique();

            entity.HasIndex(x => x.Username)
                .IsUnique();
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasIndex(x => x.Token)
                .IsUnique();

            entity.Property(x => x.Token)
                .HasMaxLength(256);

            entity.HasOne(r => r.User)
                .WithMany()
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ItineraryStop>(entity =>
        {
            entity.HasKey(e => e.Id);

            entity.HasOne<SavedTrip>()
                .WithMany(trip => trip.ItineraryStops)
                .HasForeignKey(stop => stop.SavedTripId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(stop => stop.SavedTripId);
        });

        modelBuilder.Entity<ItineraryLeg>(entity =>
        {
            entity.ToTable("ItineraryLegs");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Mode).HasMaxLength(64);
            entity.Property(e => e.Currency).HasMaxLength(16);
            entity.Property(e => e.Provider).HasMaxLength(128);
            entity.HasOne<SavedTrip>()
                .WithMany()
                .HasForeignKey(e => e.SavedTripId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(e => new { e.SavedTripId, e.DayIndex, e.Order });
        });

        modelBuilder.Entity<ItineraryRouteSegment>(entity =>
        {
            entity.ToTable("ItineraryRouteSegments");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Type).HasMaxLength(64);
            entity.Property(e => e.Name).HasMaxLength(256);
            entity.HasOne<SavedTrip>()
                .WithMany()
                .HasForeignKey(e => e.SavedTripId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(e => new { e.SavedTripId, e.DayIndex, e.Order });
            entity.HasIndex(e => e.LegId);
        });

        modelBuilder.Entity<BudgetBreakdown>(entity =>
        {
            entity.ToTable("BudgetBreakdown");

            // One row per fixed category per trip; upserts key off both.
            entity.HasKey(b => new { b.SavedTripId, b.Category });

            entity.HasOne(b => b.SavedTrip)
                .WithMany(trip => trip.BudgetBreakdowns)
                .HasForeignKey(b => b.SavedTripId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.Property(b => b.Category).HasMaxLength(64);
        });

        modelBuilder.Entity<Recommendation>(entity =>
        {
            entity.ToTable("Recommendations");
            entity.HasKey(r => r.Id);
            entity.Property(r => r.Name).HasMaxLength(200).IsRequired();
            entity.Property(r => r.Subtitle).HasMaxLength(300);
            entity.Property(r => r.Category).HasMaxLength(64).IsRequired();
            entity.Property(r => r.Destination).HasMaxLength(200).IsRequired();
            entity.Property(r => r.Rating).HasPrecision(3, 1);
            entity.Property(r => r.Status).HasMaxLength(16).IsRequired();
            entity.Property(r => r.ImageUrl).HasMaxLength(2048);
            entity.HasIndex(r => new { r.Status, r.Category });
        });

        modelBuilder.Entity<HotelSearchCache>(entity =>
        {
            entity.ToTable("HotelSearchCache");
            entity.HasKey(x => x.CacheKey);
            entity.Property(x => x.CacheKey).HasMaxLength(256);
            entity.Property(x => x.PayloadJson).IsRequired();
            entity.Property(x => x.FetchedAtUtc).IsRequired();
            entity.Property(x => x.Source).HasMaxLength(64);
        });

        modelBuilder.Entity<DestinationSearchCache>(entity =>
        {
            entity.ToTable("DestinationSearchCache");
            entity.HasKey(x => x.CacheKey);
            entity.Property(x => x.CacheKey).HasMaxLength(256);
            entity.Property(x => x.Query).HasMaxLength(256);
            entity.Property(x => x.PayloadJson).IsRequired();
            entity.Property(x => x.FetchedAtUtc).IsRequired();
        });
    }
}