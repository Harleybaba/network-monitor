"""
Network scanner.
Discovers live hosts on the local subnet via concurrent pinging.
Attempts hostname resolution and falls back gracefully.
"""
import asyncio
import socket
import logging
from typing import Optional
from app.services.pinger import ping_multiple
from app.config import settings

logger = logging.getLogger(__name__)


async def resolve_hostname(ip: str) -> Optional[str]:
    """Reverse DNS lookup, returns None on failure."""
    loop = asyncio.get_event_loop()
    try:
        result = await asyncio.wait_for(
            loop.run_in_executor(None, socket.gethostbyaddr, ip),
            timeout=1.0,
        )
        return result[0]
    except Exception:
        return None


async def scan_network(network_prefix: str) -> list[dict]:
    """
    Scan all 254 addresses in a /24 subnet.
    Returns list of {ip, hostname, latency_ms} for live hosts.
    """
    ips = [f"{network_prefix}.{i}" for i in range(1, 255)]

    logger.info(f"Scanning {len(ips)} addresses on {network_prefix}.0/24 ...")
    results = await ping_multiple(ips, timeout=settings.ping_timeout)

    live = {ip: ms for ip, ms in results.items() if ms is not None}
    logger.info(f"Scan complete — {len(live)} hosts found")

    # Resolve hostnames concurrently for live hosts only
    hostname_tasks = [resolve_hostname(ip) for ip in live]
    hostnames = await asyncio.gather(*hostname_tasks, return_exceptions=True)

    devices = []
    for ip, hostname in zip(live.keys(), hostnames):
        devices.append({
            "ip": ip,
            "hostname": hostname if isinstance(hostname, str) else None,
            "latency_ms": live[ip],
        })

    return sorted(devices, key=lambda d: list(map(int, d["ip"].split("."))))


def ip_to_id(ip: str) -> str:
    return ip.replace(".", "-")
