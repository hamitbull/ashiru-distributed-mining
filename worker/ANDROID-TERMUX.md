# ASHIRU Android / Termux Mining Setup

This guide is for an Android phone that you own and are allowed to use. It builds the official XMRig CPU miner locally in Termux. It does not install a hidden service, bypass provider rules, or enable GPU mining.

## Important limits

- Monero uses RandomX. On Android, this setup is **CPU mining only**. XMRig's Android builds disable GPU backends; Android phone GPUs are not used by this guide.
- A phone is a test node, not a realistic profit-making server. Mining can heat the device, throttle performance, drain the battery and shorten battery life. Start with one thread, keep the phone cool, do not mine while charging unattended, and stop if it becomes hot.
- Do not use free cloud computers unless their terms explicitly permit cryptocurrency mining.
- Never put a wallet seed phrase or private key into this setup. Only a public Monero wallet address is needed.
- The ASHIRU API token is a control credential. Do not publish it or commit it to GitHub.

## 1. Install Termux

Install Termux from its official F-Droid or GitHub source. Do not mix APKs from different sources because their signing keys can differ.

Official project: https://github.com/termux/termux-app

Open Termux and update packages:

```sh
pkg update && pkg upgrade -y
pkg install -y git cmake clang make libuv openssl pkg-config python
```

## 2. Check that Android is 64-bit

```sh
uname -m
getprop ro.product.cpu.abi
```

Continue only if the output indicates `aarch64` or `arm64-v8a`. RandomX mining on 32-bit ARM is not recommended and this guide does not support it.

## 3. Build official XMRig

```sh
cd ~
git clone https://github.com/xmrig/xmrig.git
cd xmrig
mkdir -p build
cd build
cmake .. -DWITH_HWLOC=OFF
make -j2
```

The build may take time and use storage/CPU. If the phone heats up, stop the build and let it cool.

Check the binary:

```sh
./xmrig --version
```

## 4. Start a small test (CPU only)

You must first choose a Monero pool and have your own public XMR wallet address. Use the pool's official website to confirm its current host, port, TLS requirement, payout threshold and fees.

Replace the placeholders below with the pool host and port and your public wallet address. Start with one CPU thread:

```sh
./xmrig -o POOL_HOST:POOL_PORT -u YOUR_PUBLIC_XMR_WALLET -p ashiru-phone --coin monero --threads=1
```

If the pool specifically requires TLS, use its TLS port and add `--tls`. Do not guess the port or turn TLS on/off without checking the pool's instructions.

Stop mining with `Ctrl+C`.

## 5. Register the phone in the ASHIRU dashboard

The current ASHIRU worker agent only registers the phone and sends heartbeats; it does not yet read XMRig's hashrate or control the miner. Run it separately after setting the Cloudflare Worker secret.

In Termux, set the values privately in the current shell (replace the token locally; never send it in chat or commit it):

```sh
export ASHIRU_API_URL="https://ashiru-distributed-mining-api.hamitbull.workers.dev"
export ASHIRU_CONTROL_TOKEN="PASTE_YOUR_CLOUDFLARE_SECRET_HERE"
export ASHIRU_WORKER_ID="ashiru-android-01"
export ASHIRU_WORKER_NAME="ASHIRU Android CPU"
export ASHIRU_PROVIDER="personal-device"
python ~/ashiru-distributed-mining/worker/agent.py
```

If you have not cloned the ASHIRU repository on this phone yet:

```sh
cd ~
git clone https://github.com/hamitbull/ashiru-distributed-mining.git
```

The dashboard will show the phone as a registered CPU/general node while the agent is running. **Hashrate and accepted shares are not yet integrated into the ASHIRU dashboard**; that is the next development step. The miner and heartbeat agent are separate processes.

## 6. Safe operating rules

- Start with one thread; do not use all phone cores.
- Prefer Wi-Fi and monitor device temperature.
- Stop if the phone becomes hot, unstable, or the battery swells.
- Do not run mining in the background on somebody else's device.
- Mining revenue is uncertain and may be lower than electricity, data and device wear costs.
