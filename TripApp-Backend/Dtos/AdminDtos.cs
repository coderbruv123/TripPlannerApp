namespace TripApp_Backend.Dtos;

public class UserDto
{
    public Guid Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = UserRole.User.ToString();
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public string? Nickname { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Occupation { get; set; }
    public string? Location { get; set; }
}

public class UpdateUserRoleDto
{
    public string Role { get; set; } = null!;
}

public class SetUserStatusDto
{
    public bool IsActive { get; set; }
}

public class AdminStatsDto
{
    public int TotalUsers { get; set; }
    public int ActiveUsers { get; set; }
    public int AdminUsers { get; set; }
    public int SuperAdminUsers { get; set; }
    public int NewUsersThisMonth { get; set; }
}

public class AdminSystemOverviewDto
{
    public DateTime ServerTimeUtc { get; set; }
    public string Environment { get; set; } = string.Empty;
    public bool DatabaseConnected { get; set; }
    public bool GeoapifyConfigured { get; set; }
    public int TotalUsers { get; set; }
    public int ActiveUsers { get; set; }
    public int AdminUsers { get; set; }
    public int SuperAdminUsers { get; set; }
    public int NewUsersThisMonth { get; set; }
    public int SavedTrips { get; set; }
    public int Recommendations { get; set; }
    public int HotelCacheEntries { get; set; }
    public int RefreshTokens { get; set; }
    public List<UserDto> RecentUsers { get; set; } = [];
}

public class AdminSavedTripDto
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string DestinationName { get; set; } = string.Empty;
    public string DestinationCountry { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class AdminResultDto
{
    public bool Success { get; set; }
    public string? ErrorCode { get; set; }
    public string? Message { get; set; }
    public UserDto? Data { get; set; }
}
