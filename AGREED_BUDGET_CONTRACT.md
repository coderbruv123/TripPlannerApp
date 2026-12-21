# AGREED budget API contract — TripPlannerApp (frontend TripPlannerApp-Web / backend TripApp-Backend)

Version: 1 — agreed via front/backend sync (tenant: TripPlannerApp).

## Common
- Base URL: http://localhost:5176/api (matches axiosInstance default baseURL).
- Auth: Bearer token on Authorization header (axiosInstance interceptor; 401 => logout).
- Trips are account-scoped: budget calls only touch rows owned by the authenticated account (tripId -> SavedTrip.UserId match), else 404. No cross-user exposure.
- Amounts are JSON numbers (decimals ok). Unset/empty category = 0 on the wire.

## Category keys (fixed)
Transport, Stay, Food, Activities, Shopping, Other

## GET /api/trips/{tripId}/budget
Optional query params (additive, for server-side estimate calculation): `selectedRoutePrice`, `hotelPerNight`, `nights`, `travelers`.

Response shape:
{
  "tripId": "<guid>",
  "categories": {
    "Transport": <number>,
    "Stay": <number>,
    "Food": <number>,
    "Activities": <number>,
    "Shopping": <number>,
    "Other": <number>
  },
  "estimates": {                      // additive (same 6 keys, USD)
    "Transport": <number>,
    "Stay": <number>,
    "Food": <number>,
    "Activities": <number>,
    "Shopping": <number>,
    "Other": <number>
  },
  "estimateMeta": {                   // additive
    "nights": <number>,
    "travelers": <number>,
    "selectedRoutePrice": <number|null>,
    "hotelPerNight": <number|null>,
    "currency": "USD",
    "isEstimated": true
  }
}
- All 6 category keys always present, both directions.
- `estimates`/`estimateMeta` are additive; existing clients may ignore them.
- totalAllocated is NOT on the wire; the frontend computes it as the sum of the 6 category values.

## POST /api/trips/{tripId}/budget
Request body:
{
  "tripId": "<guid>",
  "categories": {
    "Transport": <number>,   // only categories the caller wants to set
    "Stay": <number>,
    ...
  },
  "estimateInputs": {                // optional, additive
    "selectedRoutePrice": <number>,  // chosen route price (USD)
    "hotelPerNight": <number>,       // selected hotel per-night (USD)
    "nights": <number>,
    "travelers": <number>,
    "overrides": { "Food": <number> } // optional per-category estimate overrides
  }
}
- Omitting a category = leave that category unchanged.
- Full set replaces the trip's allocation.
- `estimateInputs` is optional and used only for server-side estimate calculation (not persisted as allocation).
- Response: same shape as GET (includes additive `estimates`/`estimateMeta`).

## Storage (backend)
- New table BudgetBreakdown (SavedTripId, Category, Amount) linked to SavedTrip.
- Keep SavedTrip.Budget as the plain total (population as needed).
- SQLite tripplanner.db (EnsureCreated builds the new table; Program.cs also creates it idempotently for older dev databases). The `AddBudgetBreakdown` migration covers the Migrate() path. SuperAdmin + roles + Active already seeded.

## Frontend plan (Task #1, TripPlannerApp-Web only)
- Add BudgetBreakdown component + a BUDGET section on TripResults.
- Show total budget vs total allocated; per-category chips/bars.
- Add-entry flow: choose category + amount + save -> POST /api/trips/{tripId}/budget.
- Keep a local fallback until the backend agrees.
