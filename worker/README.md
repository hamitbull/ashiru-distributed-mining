# ASHIRU Worker Agent

This lightweight Python agent registers a permitted compute machine with the ASHIRU dashboard and sends a heartbeat every 60 seconds. It does **not** start mining or run GPU jobs.

## Requirements

- Python 3.9+
- Network access to the ASHIRU Worker API
- NVIDIA drivers and `nvidia-smi` for automatic NVIDIA GPU detection (optional)

## Configure

Set these environment variables on the machine that will run the agent:

- `ASHIRU_API_URL`: `https://ashiru-distributed-mining-api.hamitbull.workers.dev`
- `ASHIRU_CONTROL_TOKEN`: your Cloudflare Worker secret value. Never commit it or share it.
- `ASHIRU_WORKER_ID`: a unique ID, e.g. `gpu-node-01`
- `ASHIRU_WORKER_NAME`: a display name, e.g. `My GPU Server`
- `ASHIRU_PROVIDER`: optional provider label, defaults to `self-hosted`
- `ASHIRU_HEARTBEAT_SECONDS`: optional interval, minimum 30 seconds

## Run

```bash
python3 worker/agent.py
```

The machine should appear in the dashboard while the agent is running. Stop it with Ctrl+C. This is a prototype using the shared control token; use only on machines you own or are authorized to manage. Free compute providers may prohibit cryptocurrency mining, so check their terms before running any workload.
