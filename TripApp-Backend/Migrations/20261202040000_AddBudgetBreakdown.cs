using System;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using TripApp_Backend.Data;

#nullable disable

namespace TripApp_Backend.Migrations
{
    /// <summary>
    /// Adds the per-category budget allocation table. SQLite dev databases get
    /// the same table idempotently from Program.cs (EnsureCreated does not
    /// alter existing files); this migration is what the Migrate() path uses.
    /// </summary>
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20261202040000_AddBudgetBreakdown")]
    public partial class AddBudgetBreakdown : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BudgetBreakdown",
                columns: table => new
                {
                    SavedTripId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Category = table.Column<string>(type: "TEXT", maxLength: 64, nullable: false),
                    Amount = table.Column<decimal>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BudgetBreakdown", x => new { x.SavedTripId, x.Category });
                    table.ForeignKey(
                        name: "FK_BudgetBreakdown_SavedTrips_SavedTripId",
                        column: x => x.SavedTripId,
                        principalTable: "SavedTrips",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BudgetBreakdown");
        }
    }
}
