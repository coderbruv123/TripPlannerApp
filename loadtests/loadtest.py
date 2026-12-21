#!/usr/bin/env python3
"""
NFR-001 load test (stdlib only).
Runs 50 concurrent virtual users (threads) against:
  - GET  /api/destinations?search=Kathmandu
  - POST /api/trips/search
Prints p95 and PASS/FAIL vs 3000ms threshold. Writes results to loadtests/results.md.

IMPORTANT: Run the backend in mock-external-data mode to avoid hitting paid/external providers:
  LoadTest__UseMockExternalData=true ASPNETCORE_ENVIRONMENT=Development \
    dotnet run --no-launch-profile --project TripApp-Backend/TripApp-Backend.csproj --urls http://localhost:5176

Mock mode returns deterministic in-process responses for destination/route/airport lookups (no GeoDB/OSRM/airport-dataset HTTP calls). The DB and request pipeline still execute.
"""
import argparse, concurrent.futures, json, statistics, time, urllib.request, urllib.error, os, datetime

DEFAULT_BASE = os.environ.get("BASE_URL", "http://localhost:5176")
SEARCH_BODY = {
    "originLat": 27.7172, "originLng": 85.3240,
    "destinationLat": 28.2096, "destinationLng": 83.9856,
    "budget": 100,
}

def do_get(base):
    url = f"{base}/api/destinations?search=Kathmandu"
    t0 = time.perf_counter()
    try:
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=10) as r:
            r.read()
            status = r.status
    except Exception as e:
        return (time.perf_counter()-t0)*1000, getattr(e, 'code', 0) or 0, str(e)
    return (time.perf_counter()-t0)*1000, status, None

def do_post(base):
    url = f"{base}/api/trips/search"
    data = json.dumps(SEARCH_BODY).encode()
    t0 = time.perf_counter()
    try:
        req = urllib.request.Request(url, data=data, headers={"Content-Type":"application/json","Accept":"application/json"})
        with urllib.request.urlopen(req, timeout=30) as r:
            r.read()
            status = r.status
    except Exception as e:
        return (time.perf_counter()-t0)*1000, getattr(e, 'code', 0) or 0, str(e)
    return (time.perf_counter()-t0)*1000, status, None

def percentile(values, p):
    if not values: return 0.0
    vals = sorted(values)
    k = (len(vals)-1) * (p/100)
    f = int(k); c = min(f+1, len(vals)-1)
    if f == c: return vals[f]
    return vals[f] + (vals[c]-vals[f])*(k-f)

def run_scenario(name, fn, base, vus, iterations_per_vu):
    latencies=[]; errors=0; statuses={}
    def worker():
        out=[]
        for _ in range(iterations_per_vu):
            ms, status, err = fn(base)
            out.append((ms,status,err))
        return out
    t0=time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=vus) as ex:
        futs=[ex.submit(worker) for _ in range(vus)]
        for f in concurrent.futures.as_completed(futs):
            for ms,status,err in f.result():
                latencies.append(ms)
                statuses[status]=statuses.get(status,0)+1
                if err or status >= 400 or status == 0:
                    errors += 1
    wall = time.perf_counter()-t0
    return {
        "name": name,
        "vus": vus,
        "requests": len(latencies),
        "errors": errors,
        "p50_ms": round(percentile(latencies,50),2),
        "p95_ms": round(percentile(latencies,95),2),
        "p99_ms": round(percentile(latencies,99),2),
        "max_ms": round(max(latencies) if latencies else 0,2),
        "avg_ms": round(statistics.mean(latencies),2) if latencies else 0,
        "wall_s": round(wall,2),
        "statuses": statuses,
    }

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--base-url", default=DEFAULT_BASE)
    ap.add_argument("--vus", type=int, default=50)
    ap.add_argument("--iterations", type=int, default=2, help="requests per VU per scenario")
    args=ap.parse_args()
    base=args.base_url.rstrip("/")
    # warmup
    do_get(base); do_post(base)

    scenarios=[
        run_scenario("GET /api/destinations?search=", do_get, base, args.vus, args.iterations),
        run_scenario("POST /api/trips/search", do_post, base, args.vus, args.iterations),
    ]
    threshold=3000.0
    lines=[]
    lines.append(f"# NFR-001 Load Test Results")
    lines.append("")
    lines.append(f"- Date (UTC): {datetime.datetime.utcnow().isoformat()}Z")
    lines.append(f"- Base URL: {base}")
    lines.append(f"- Tool: Python stdlib threaded load test (`loadtests/loadtest.py`), 50 VUs")
    lines.append(f"- Threshold: p95 <= {threshold:.0f} ms (3s)")
    lines.append(f"- Mode: backend run with `LoadTest__UseMockExternalData=true` to avoid hitting paid/external providers (GeoDB/OSRM/airport dataset). DB + API pipeline still exercised.")
    lines.append("")
    overall_pass=True
    for s in scenarios:
        ok = s["p95_ms"] <= threshold and s["errors"] == 0
        overall_pass = overall_pass and ok
        lines.append(f"## {s['name']}")
        lines.append(f"- VUs: {s['vus']}  Requests: {s['requests']}  Errors: {s['errors']}")
        lines.append(f"- p50: {s['p50_ms']} ms  p95: {s['p95_ms']} ms  p99: {s['p99_ms']} ms  max: {s['max_ms']} ms  avg: {s['avg_ms']} ms")
        lines.append(f"- Status counts: {s['statuses']}")
        lines.append(f"- Result: {'PASS' if ok else 'FAIL'} (p95 {'<=' if s['p95_ms']<=threshold else '>'} 3000ms, errors={s['errors']})")
        lines.append("")
    lines.append(f"## Overall: {'PASS' if overall_pass else 'FAIL'}")
    report="\n".join(lines) + "\n"
    print(report)
    out=os.path.join(os.path.dirname(__file__), "results.md")
    with open(out,"w") as f: f.write(report)
    print(f"Saved: {out}")
    raise SystemExit(0 if overall_pass else 1)

if __name__=='__main__':
    main()
