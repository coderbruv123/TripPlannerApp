using Microsoft.EntityFrameworkCore;
using TripApp_Backend.Data;
using TripApp_Backend.Dtos;
using TripApp_Backend.Models;

namespace TripApp_Backend.Services.Admin;

public class AdminService : IAdminService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IHostEnvironment _environment;

    public AdminService(ApplicationDbContext context, IConfiguration configuration, IHostEnvironment environment)
    {
        _context = context;
        _configuration = configuration;
        _environment = environment;
    }

    public async Task<List<UserDto>> AllUsersAsync()
    {
        var users = await _context.Users
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return users.Select(ToUserDto).ToList();
    }

    public async Task<List<UserDto>> SearchUsersAsync(string? query)
    {
        if (string.IsNullOrWhiteSpace(query))
            return await AllUsersAsync();

        var term = query.Trim();

        var users = await _context.Users
            .AsNoTracking()
            .Where(x => x.Username.Contains(term) || x.Email.Contains(term))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return users.Select(ToUserDto).ToList();
    }

    public async Task<UserDto?> GetUserByIdAsync(Guid id)
    {
        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);

        return user == null ? null : ToUserDto(user);
    }

    public async Task<AdminResultDto> UpdateUserRoleAsync(Guid id, string role, Guid? actorId)
    {
        if (!Enum.TryParse<UserRole>(role, true, out var parsedRole))
            return Error("INVALID_ROLE", "Invalid role. Use 'User', 'Admin' or 'SuperAdmin'.");

        if (parsedRole == UserRole.SuperAdmin)
            return Error("ROLE_NOT_ASSIGNABLE", "SuperAdmin role cannot be assigned.");
        if (parsedRole != UserRole.Admin && parsedRole != UserRole.User)
            return Error("ROLE_NOT_ASSIGNABLE", "Only 'User' or 'Admin' roles can be assigned.");

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Id == id);
        if (user == null)
            return Error("USER_NOT_FOUND", "User not found.");

        if (user.Role == UserRole.SuperAdmin)
            return Error("ROLE_PROTECTED", "A SuperAdmin's role cannot be changed.");

        if (id == actorId)
            return Error("SELF_ACTION", "You cannot change your own role.");

        user.Role = parsedRole;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Success("Role updated successfully.", ToUserDto(user));
    }

    public async Task<AdminResultDto> SetUserStatusAsync(Guid id, bool isActive, Guid? actorId)
    {
        var user = await _context.Users.FirstOrDefaultAsync(x => x.Id == id);
        if (user == null)
            return Error("USER_NOT_FOUND", "User not found.");

        if (user.Role == UserRole.SuperAdmin)
            return Error("ROLE_PROTECTED", "A SuperAdmin account cannot be suspended.");

        if (id == actorId)
            return Error("SELF_ACTION", "You cannot change your own account status.");

        user.IsActive = isActive;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        var message = isActive ? "User activated." : "User suspended.";
        return Success(message, ToUserDto(user));
    }

    public async Task<AdminResultDto> DeleteUserAsync(Guid id, Guid? actorId)
    {
        var user = await _context.Users.FirstOrDefaultAsync(x => x.Id == id);
        if (user == null)
            return Error("USER_NOT_FOUND", "User not found.");

        if (user.Role == UserRole.SuperAdmin)
            return Error("ROLE_PROTECTED", "A SuperAdmin account cannot be deleted.");

        if (id == actorId)
            return Error("SELF_ACTION", "You cannot delete your own account.");

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();

        return Success("User deleted successfully.", null);
    }

    public async Task<AdminStatsDto> GetStatsAsync()
    {
        var now = DateTime.UtcNow;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        return new AdminStatsDto
        {
            TotalUsers = await _context.Users.CountAsync(),
            ActiveUsers = await _context.Users.CountAsync(x => x.IsActive),
            AdminUsers = await _context.Users.CountAsync(x => x.Role == UserRole.Admin),
            SuperAdminUsers = await _context.Users.CountAsync(x => x.Role == UserRole.SuperAdmin),
            NewUsersThisMonth = await _context.Users.CountAsync(x => x.CreatedAt >= monthStart)
        };
    }

    public async Task<AdminSystemOverviewDto> GetSystemOverviewAsync()
    {
        var now = DateTime.UtcNow;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var dbConnected = await _context.Database.CanConnectAsync();
        var geoapifyConfigured = !string.IsNullOrWhiteSpace(_configuration["Geoapify:ApiKey"]);

        var recentUsers = await _context.Users
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .Take(5)
            .ToListAsync();

        return new AdminSystemOverviewDto
        {
            ServerTimeUtc = now,
            Environment = _environment.EnvironmentName,
            DatabaseConnected = dbConnected,
            GeoapifyConfigured = geoapifyConfigured,
            TotalUsers = await _context.Users.CountAsync(),
            ActiveUsers = await _context.Users.CountAsync(x => x.IsActive),
            AdminUsers = await _context.Users.CountAsync(x => x.Role == UserRole.Admin),
            SuperAdminUsers = await _context.Users.CountAsync(x => x.Role == UserRole.SuperAdmin),
            NewUsersThisMonth = await _context.Users.CountAsync(x => x.CreatedAt >= monthStart),
            SavedTrips = await _context.SavedTrips.CountAsync(),
            Recommendations = await _context.Recommendations.CountAsync(),
            HotelCacheEntries = await _context.HotelSearchCaches.CountAsync(),
            RefreshTokens = await _context.RefreshTokens.CountAsync(),
            RecentUsers = recentUsers.Select(ToUserDto).ToList()
        };
    }

    public async Task<AdminResultDto> ClearHotelCacheAsync()
    {
        var count = await _context.HotelSearchCaches.CountAsync();
        if (count == 0)
            return Success("Hotel cache is already empty.", null);

        _context.HotelSearchCaches.RemoveRange(_context.HotelSearchCaches);
        await _context.SaveChangesAsync();
        return Success($"Cleared {count} hotel cache entr{(count == 1 ? "y" : "ies")}.", null);
    }

    public async Task<List<AdminSavedTripDto>> GetRecentSavedTripsAsync(int take = 20)
    {
        take = Math.Clamp(take, 1, 100);
        return await _context.SavedTrips
            .AsNoTracking()
            .OrderByDescending(x => x.UpdatedAt)
            .Take(take)
            .Select(x => new AdminSavedTripDto
            {
                Id = x.Id,
                UserId = x.UserId,
                Username = x.User != null ? x.User.Username : "",
                Email = x.User != null ? x.User.Email : "",
                Title = x.Title,
                DestinationName = x.DestinationName,
                DestinationCountry = x.DestinationCountry,
                CreatedAt = x.CreatedAt,
                UpdatedAt = x.UpdatedAt
            })
            .ToListAsync();
    }

    public async Task<AdminResultDto> DeleteSavedTripAsync(Guid id)
    {
        var trip = await _context.SavedTrips.FirstOrDefaultAsync(x => x.Id == id);
        if (trip == null)
            return Error("TRIP_NOT_FOUND", "Saved trip not found.");

        _context.SavedTrips.Remove(trip);
        await _context.SaveChangesAsync();
        return Success("Saved trip deleted.", null);
    }

    private static UserDto ToUserDto(User user) =>
        new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            Role = user.Role.ToString(),
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt
        };

    private static AdminResultDto Success(string message, UserDto? data) =>
        new AdminResultDto { Success = true, Message = message, Data = data };

    private static AdminResultDto Error(string code, string message) =>
        new AdminResultDto { Success = false, ErrorCode = code, Message = message };
}
