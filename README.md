# NetWatch — Real-Time Network Monitor

A full-stack network monitoring dashboard built with **Python (FastAPI)** and **React**. Discovers devices on your LAN, tracks ping latency and packet loss in real time, monitors bandwidth, and fires alerts when thresholds are breached — all streamed live over WebSocket.

## Features

| Feature | Detail |
|---|---|
| **Device Discovery** | Concurrent /24 subnet scan, reverse DNS resolution |
| **Ping Tracking** | Per-device latency history (sparklines), packet loss %, uptime % |
| **Bandwidth Monitor** | Host NIC I/O via `psutil`, live area chart |
| **Alert Engine** | Warning/critical thresholds for latency, loss, and device state changes |
| **WebSocket** | All data pushed live; REST fallback polling when WS is unavailable |
| **REST API** | FastAPI with auto-generated OpenAPI docs at `/docs` |

## Tech Stack

```
backend/    Python 3.12 · FastAPI · uvicorn · asyncio · psutil · ping3
frontend/   React 18 · Vite · Recharts · Lucide React
infra/      Docker · docker-compose · nginx
```

## Screenshots

> _Dashboard, Devices, and Alerts pages — dark navy UI with live charts._

## Quick Start

### Option A — Docker (recommended)

```bash
git clone https://github.com/YOUR_USERNAME/network-monitor.git
cd network-monitor

# Set your subnet prefix
echo "NETWORK_RANGE=192.168.1" > .env

docker-compose up --build
```

Open **http://localhost:3000**

> **Note:** The backend container uses `network_mode: host` so it can send ICMP pings to your real LAN. This requires Linux. On macOS/Windows, run natively (Option B).

---

### Option B — Run locally

**Backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env            # edit NETWORK_RANGE to match your subnet
uvicorn app.main:app --reload
```

> On Linux, `ping3` needs raw socket access. Either run with `sudo` or grant the capability:
> ```bash
> sudo setcap cap_net_raw+ep $(which python3)
> ```
> On macOS and Windows, the subprocess fallback kicks in automatically.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** — Vite proxies `/api` and `/ws` to `localhost:8000`.

---

## API Reference

Interactive docs at **http://localhost:8000/docs**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/devices/` | List all known devices |
| `GET` | `/api/devices/{id}` | Single device with full ping history |
| `DELETE` | `/api/devices/{id}` | Remove device from registry |
| `GET` | `/api/metrics/summary` | Network-wide summary stats |
| `GET` | `/api/metrics/bandwidth` | Bandwidth history (last N snapshots) |
| `GET` | `/api/alerts/` | Alert log, filterable by severity |
| `PATCH` | `/api/alerts/{id}/acknowledge` | Acknowledge a single alert |
| `DELETE` | `/api/alerts/acknowledge-all` | Acknowledge all alerts |
| `WS` | `/ws` | Real-time event stream |

### WebSocket events

```jsonc
// Events pushed from server → client
{ "event": "init",            "data": { "summary", "devices", "alerts", "bandwidth_history" } }
{ "event": "ping_update",     "data": { "devices": [...] } }
{ "event": "scan_complete",   "data": { "summary", "devices" } }
{ "event": "bandwidth_update","data": { BandwidthSnapshot } }
{ "event": "alert",           "data": { Alert } }
```

## Configuration

Edit `backend/.env` (or set environment variables):

```dotenv
NETWORK_RANGE=192.168.1      # First 3 octets of your subnet
SCAN_INTERVAL=30             # Full scan every N seconds
PING_INTERVAL=5              # Latency poll every N seconds
PING_TIMEOUT=1.0             # Per-host ping timeout
LATENCY_WARNING_MS=100       # Warning threshold
LATENCY_CRITICAL_MS=300      # Critical threshold
PACKET_LOSS_WARNING=10       # Loss % to mark a device unstable
```

## Project Structure

```
network-monitor/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + lifespan
│   │   ├── config.py            # Pydantic settings
│   │   ├── models/schemas.py    # All data models
│   │   ├── services/
│   │   │   ├── pinger.py        # Cross-platform ICMP ping
│   │   │   ├── scanner.py       # Subnet discovery
│   │   │   └── monitor.py       # Background tasks + WS broadcast
│   │   └── routes/
│   │       ├── devices.py
│   │       ├── metrics.py
│   │       ├── alerts.py
│   │       └── ws.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api/client.js        # REST wrapper
│   │   ├── hooks/
│   │   │   ├── useWebSocket.js  # WS with auto-reconnect
│   │   │   └── useNetworkStore.js
│   │   ├── components/          # Sidebar, charts, badges
│   │   └── pages/               # Dashboard, Devices, Alerts
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
├── docker-compose.yml
└── README.md
```

## License

MIT
