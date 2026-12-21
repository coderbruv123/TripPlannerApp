#!/usr/bin/env python3
"""Compute availability % from an uptime_check.py log."""
import argparse, collections

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('log', nargs='?', default='ops/uptime.log')
    args = ap.parse_args()
    counts = collections.Counter()
    total = 0
    with open(args.log, 'r', encoding='utf-8') as f:
        for line in f:
            line=line.strip()
            if not line: continue
            parts = line.split('\t')
            if len(parts) < 2: continue
            state = parts[1].strip().upper()
            if state in ('UP','DOWN'):
                counts[state] += 1
                total += 1
    up = counts.get('UP', 0)
    down = counts.get('DOWN', 0)
    pct = (up/total*100) if total else 0.0
    print(f"log: {args.log}")
    print(f"total: {total}  up: {up}  down: {down}")
    print(f"availability: {pct:.2f}%")
    if total == 0:
        raise SystemExit(1)

if __name__ == '__main__':
    main()
