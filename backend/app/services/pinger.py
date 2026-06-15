"""
Cross-platform ping service.
Tries ping3 first (needs root on Linux for ICMP).
Falls back to subprocess for environments without raw socket access.
"""
import asyncio
import subprocess
import platform
import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)

_ping3_available = False
try:
    import ping3
    ping3.EXCEPTIONS = False
    _ping3_available = True
except ImportError:
    pass


async def ping_host(ip: str, timeout: float = 1.0) -> Optional[float]:
    """
    Ping a host and return latency in ms, or None on timeout/failure.
    Runs in a thread pool to avoid blocking the event loop.
    """
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _sync_ping, ip, timeout)


def _sync_ping(ip: str, timeout: float) -> Optional[float]:
    if _ping3_available:
        result = _ping3_ping(ip, timeout)
        if result is not None:
            return result
    return _subprocess_ping(ip, timeout)


def _ping3_ping(ip: str, timeout: float) -> Optional[float]:
    try:
        result = ping3.ping(ip, timeout=timeout, unit="ms")
        if result is False or result is None:
            return None
        return round(float(result), 2)
    except Exception:
        return None


def _subprocess_ping(ip: str, timeout: float) -> Optional[float]:
    """Subprocess ping as universal fallback."""
    system = platform.system().lower()
    timeout_int = max(1, int(timeout))

    if system == "windows":
        cmd = ["ping", "-n", "1", "-w", str(timeout_int * 1000), ip]
        pattern = r"Average = (\d+)ms"
    else:
        cmd = ["ping", "-c", "1", "-W", str(timeout_int), ip]
        pattern = r"time[=<]([\d.]+) ?ms"

    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout + 2,
        )
        if result.returncode != 0:
            return None
        match = re.search(pattern, result.stdout)
        if match:
            return round(float(match.group(1)), 2)
        return None
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception) as e:
        logger.debug(f"Subprocess ping failed for {ip}: {e}")
        return None


async def ping_multiple(ips: list[str], timeout: float = 1.0) -> dict[str, Optional[float]]:
    """Ping multiple hosts concurrently."""
    tasks = [ping_host(ip, timeout) for ip in ips]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return {
        ip: (r if not isinstance(r, Exception) else None)
        for ip, r in zip(ips, results)
    }
