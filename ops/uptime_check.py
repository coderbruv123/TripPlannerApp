#!/usr/bin/env python3
"""Ping /health on an interval and append timestamped UP/DOWN lines to a log."""
import argparse, datetime, time, urllib.request, json, os

def check(base_url, timeout):
    url = base_url.rstrip('/') + '/health'
    try:
        req = urllib.request.Request(url, headers={'Accept':'application/json'})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read().decode('utf-8', errors='ignore')
            ok = 200 <= r.status < 300
            return ok, r.status, body[:200]
    except Exception as e:
        return False, 0, str(e)[:200]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base-url', default=os.environ.get('BASE_URL', 'http://localhost:5176'))
    ap.add_argument('--interval', type=float, default=30, help='seconds between checks')
    ap.add_argument('--log', default=os.environ.get('UPTIME_LOG', 'ops/uptime.log'))
    ap.add_argument('--once', action='store_true', help='run a single check and exit')
    ap.add_argument('--timeout', type=float, default=5)
    args = ap.parse_args()

    os.makedirs(os.path.dirname(args.log) or '.', exist_ok=True)
    while True:
        ts = datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00','Z')
        ok, status, detail = check(args.base_url, args.timeout)
        state = 'UP' if ok else 'DOWN'
        line = f"{ts}\t{state}\tstatus={status}\t{detail}\n"
        with open(args.log, 'a', encoding='utf-8') as f:
            f.write(line)
        print(line, end='')
        if args.once:
            break
        time.sleep(args.interval)

if __name__ == '__main__':
    main()
