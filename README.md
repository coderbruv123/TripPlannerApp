# TripPlannerApp

A trip planning app with a React web client, an Expo (React Native) mobile client and an ASP.NET Core API.

## Features

- **Destination search** with city and airport lookup
- **Route planning** for driving, walking, cycling and bus, plus indicative flight info, shown on an interactive MapLibre map
- **Accounts**: sign up, sign in, JWT access tokens with refresh-token rotation, profile settings
- **Saved trips** stored per account, so they follow you across web and mobile
- **Budget breakdown** per saved trip across six fixed categories (Transport, Stay, Food, Activities, Shopping, Other), with total vs allocated and a per-person view
- **Itinerary**: day-by-day stops with travel legs between them (edit on web, view and remove on mobile)
- **Stays**: nearby hotels, apartments and hostels from OpenStreetMap, cached server-side
- **Admin area** (web): dashboard, destinations, recommendations and user management with roles

## Repository layout

| Folder | What it is |
| --- | --- |
| `TripApp-Backend` | ASP.NET Core (.NET 10) API, EF Core, SQLite by default |
| `TripApp-Web` | React, TypeScript, Vite, Tailwind |
| `TripApp-Mobile` | Expo / React Native app (TypeScript) |
| `design-mockups` | HTML design mockups |
| `AGREED_BUDGET_CONTRACT.md` | The budget API contract shared by web and backend |
| `smoke_test_saved_trips.py` | Smoke test for the saved trips endpoints |

## Running locally

### Backend

```bash
cd TripApp-Backend
dotnet run
```

The API listens on `http://localhost:5176` (see `Properties/launchSettings.json`) and Swagger is available in development. On first run the SQLite database `tripplanner.db` is created and a super admin is seeded from the `Seed` section of `appsettings.json`.

To use SQL Server instead, set `Database:Provider` to `SqlServer` and provide `ConnectionStrings:DefaultConnection`.

### Web

```bash
cd TripApp-Web
npm install
npm run dev
```

The client talks to `http://localhost:5176/api` unless `VITE_API_URL` is set.

### Mobile

```bash
cd TripApp-Mobile
cp .env.example .env     # set EXPO_PUBLIC_API_URL to an address your device can reach
npm install
npx expo start -c
```

On a real device or emulator, `localhost` is the device itself, so point `EXPO_PUBLIC_API_URL` at your computer's LAN address (or a tunnel) on port 5176.

## Configuration notes

- Keep real secrets out of `appsettings.json`. Use `appsettings.Development.json` (git-ignored), environment variables or user secrets for the JWT key, the OpenRouteService API key and any database password.
- Change the seeded super admin password before deploying anywhere shared.

## Production security (NFR-002)

- **HTTPS only for auth credentials:** in non-Development environments the API enables HSTS and HTTPS redirection. Set `Security:RequireHttpsForAuth=true` in production config to reject plain-HTTP requests to `/api/auth/*` (returns 400).
- **Local dev remains HTTP:** run with `ASPNETCORE_ENVIRONMENT=Development` and use `http://localhost:5176` (default). Do not enable `Security:RequireHttpsForAuth` for local HTTP dev.
- **Web API URL (production):** set `VITE_API_URL=https://<your-api-host>/api` before building/deploying the web app.
- **Mobile API URL (production):** set `EXPO_PUBLIC_API_URL=https://<your-api-host>/api` in `TripApp-Mobile/.env` (restart Expo with `npx expo start -c`).
- **Do not commit secrets:** keep keys/passwords in env vars, user-secrets, or deployment config (not in `appsettings.json`).

## Tech stack

React, TypeScript, Vite, Tailwind CSS, MapLibre, Expo, React Native, React Navigation, ASP.NET Core, Entity Framework Core, SQLite / SQL Server, OpenStreetMap data, OSRM routing.
