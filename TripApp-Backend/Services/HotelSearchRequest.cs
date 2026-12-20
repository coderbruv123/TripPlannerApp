namespace TripApp_Backend.Models;

public class HotelSearchRequest
{
    public double Latitude { get; set; }

    public double Longitude { get; set; }

    public double RadiusKm { get; set; } = 10;

    public int Limit { get; set; } = 10;

    /// <summary>Optional city/place name. When provided without coordinates, the server geocodes it first.</summary>
    public string? Q { get; set; }
}
