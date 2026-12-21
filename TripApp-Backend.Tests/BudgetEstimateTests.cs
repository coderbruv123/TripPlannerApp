using TripApp_Backend.Dtos;
using TripApp_Backend.Services;
using Xunit;

namespace TripApp_Backend.Tests;

public class BudgetEstimateTests
{
    [Fact]
    public void ApplyEstimates_UsesRouteStayAndPerDayDefaults()
    {
        var response = new BudgetResponseDto { TripId = Guid.NewGuid() };

        BudgetService.ApplyEstimates(response, new BudgetEstimateInputDto
        {
            SelectedRoutePrice = 120m,
            HotelPerNight = 80m,
            Nights = 3,
            Travelers = 2
        });

        Assert.Equal(120m, response.Estimates["Transport"]);
        Assert.Equal(240m, response.Estimates["Stay"]); // 80 * 3
        Assert.Equal(210m, response.Estimates["Food"]); // 35 * 3 * 2
        Assert.Equal(150m, response.Estimates["Activities"]); // 25 * 3 * 2
        Assert.Equal(90m, response.Estimates["Shopping"]); // 15 * 3 * 2
        Assert.Equal(60m, response.Estimates["Other"]); // 10 * 3 * 2
        Assert.Equal("USD", response.EstimateMeta.Currency);
    }

    [Fact]
    public void ApplyEstimates_OverridesAndMissingValues()
    {
        var response = new BudgetResponseDto { TripId = Guid.NewGuid() };

        BudgetService.ApplyEstimates(response, new BudgetEstimateInputDto
        {
            SelectedRoutePrice = null,
            HotelPerNight = null,
            Nights = 2,
            Travelers = 1,
            Overrides = new Dictionary<string, decimal> { ["Food"] = 99m }
        });

        Assert.Equal(0m, response.Estimates["Transport"]);
        Assert.Equal(0m, response.Estimates["Stay"]);
        Assert.Equal(99m, response.Estimates["Food"]); // override
        Assert.Equal(50m, response.Estimates["Activities"]); // 25*2*1
    }
}
