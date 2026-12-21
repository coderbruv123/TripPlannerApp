# NFR-001 Load Test Results

- Date (UTC): 2026-12-21T13:10:49.231482Z
- Base URL: http://localhost:5176
- Tool: Python stdlib threaded load test (`loadtests/loadtest.py`), 50 VUs
- Threshold: p95 <= 3000 ms (3s)
- Mode: backend run with `LoadTest__UseMockExternalData=true` to avoid hitting paid/external providers (GeoDB/OSRM/airport dataset). DB + API pipeline still exercised.

## GET /api/destinations?search=
- VUs: 50  Requests: 100  Errors: 0
- p50: 14.24 ms  p95: 23.44 ms  p99: 35.08 ms  max: 39.16 ms  avg: 14.65 ms
- Status counts: {200: 100}
- Result: PASS (p95 <= 3000ms, errors=0)

## POST /api/trips/search
- VUs: 50  Requests: 100  Errors: 0
- p50: 29.38 ms  p95: 59.9 ms  p99: 68.21 ms  max: 72.03 ms  avg: 31.37 ms
- Status counts: {200: 100}
- Result: PASS (p95 <= 3000ms, errors=0)

## Overall: PASS
