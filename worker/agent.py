#!/usr/bin/env python3
"""ASHIRU worker heartbeat agent. Registers a compute node; does not mine."""
import json
import os
import platform
import subprocess
import time
import urllib.error
import urllib.request

API_URL = os.environ.get("ASHIRU_API_URL", "").rstrip("/")
CONTROL_TOKEN = os.environ.get("ASHIRU_CONTROL_TOKEN", "")
WORKER_ID = os.environ.get("ASHIRU_WORKER_ID", platform.node() or "ashiru-worker")
WORKER_NAME = os.environ.get("ASHIRU_WORKER_NAME", WORKER_ID)
PROVIDER = os.environ.get("ASHIRU_PROVIDER", "self-hosted")
HEARTBEAT_SECONDS = max(30, int(os.environ.get("ASHIRU_HEARTBEAT_SECONDS", "60")))


def gpu_details():
    try:
        output = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader,nounits"],
            text=True, stderr=subprocess.DEVNULL, timeout=8
        ).strip().splitlines()
        if not output:
            return None, None
        name, memory = [part.strip() for part in output[0].split(",", 1)]
        return name, int(float(memory))
    except (OSError, subprocess.SubprocessError, ValueError):
        return None, None


def post(path, payload):
    body = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        API_URL + path,
        data=body,
        headers={
            "Authorization": "Bearer " + CONTROL_TOKEN,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.loads(response.read().decode("utf-8"))


def main():
    if not API_URL.startswith("https://") or not CONTROL_TOKEN:
        raise SystemExit("Set ASHIRU_API_URL (https://...) and ASHIRU_CONTROL_TOKEN first.")

    gpu_name, vram_mb = gpu_details()
    payload = {
        "id": WORKER_ID,
        "name": WORKER_NAME,
        "provider": PROVIDER,
        "compute_type": "gpu" if gpu_name else "cpu-or-general",
        "gpu_name": gpu_name,
        "vram_mb": vram_mb,
    }

    while True:
        try:
            post("/api/workers/register", payload)
            print(f"Registered/online: {WORKER_NAME} ({gpu_name or 'GPU not detected'})")
            post("/api/workers/heartbeat", {"id": WORKER_ID})
            print("Heartbeat sent.")
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            print(f"API error {exc.code}: {detail}")
        except Exception as exc:
            print(f"Connection error: {exc}")

        time.sleep(HEARTBEAT_SECONDS)


if __name__ == "__main__":
    main()
