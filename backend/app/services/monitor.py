"""
MonitorService
==============
Owns all in-memory state and drives background tasks:
  • Full network scan every `scan_interval` seconds
  • Per-device ping poll every `ping_interval` seconds
  • Bandwidth sampling every `ping_interval` seconds
  • Alert generation when thresholds are breached
  • WebSocket fan-out to all connected clients
"""
import asyncio
import uuid
import logging
import psutil
from datetime import datetime, timedelta
from collections import deque
from typing import Optional
from fastapi import WebSocket

from app.config import settings
from app.models.schemas import (
    Device, DeviceStatus, PingResult,
    BandwidthSnapshot, Alert, AlertSeverity,
    NetworkSummary, WSEvent,
)
from app.services.pinger import ping_multiple
from app.services.scanner import scan_network, ip_to_id

logger = logging.getLogger(__name__)

PING_HISTORY_MAX = 60   # keep last 60 pings per device (~5 min at 5s interval)


class MonitorService:
    def __init__(self):
        self.devices: dict[str, Device] = {}
        self.alerts: deque[Alert] = deque(maxlen=settings.max_alerts)
        self.bandwidth_history: deque[BandwidthSnapshot] = deque(maxlen=120)
        self._clients: set[WebSocket] = set()
        self._prev_net_counters: Optional[psutil._common.snetio] = None
        self._prev_net_time: Optional[datetime] = None

    # ------------------------------------------------------------------ #
    # WebSocket client management
    # ------------------------------------------------------------------ #

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self._clients.add(ws)
        logger.info(f"WS client connected — total: {len(self._clients)}")
        # Push current state immediately on connect
        await self._send(ws, "init", self._full_state())

    def disconnect(self, ws: WebSocket):
        self._clients.discard(ws)
        logger.info(f"WS client disconnected — total: {len(self._clients)}")

    async def _broadcast(self, event: str, data: dict):
        if not self._clients:
            return
        dead = set()
        for ws in self._clients:
            try:
                await self._send(ws, event, data)
            except Exception:
                dead.add(ws)
        self._clients -= dead

    @staticmethod
    async def _send(ws: WebSocket, event: str, data: dict):
        payload = WSEvent(event=event, data=data)
        await ws.send_text(payload.model_dump_json())

    # ------------------------------------------------------------------ #
    # Background task entry point
    # ------------------------------------------------------------------ #

    async def start(self):
        logger.info("MonitorService starting …")
        await asyncio.gather(
            self._scan_loop(),
            self._ping_loop(),
            self._bandwidth_loop(),
        )

    # ------------------------------------------------------------------ #
    # Scan loop — discovers new / gone devices
    # ------------------------------------------------------------------ #

    async def _scan_loop(self):
        while True:
            try:
                discovered = await scan_network(settings.network_range)
                found_ips = {d["ip"] for d in discovered}

                # Register new devices
                for info in discovered:
                    ip = info["ip"]
                    dev_id = ip_to_id(ip)
                    if dev_id not in self.devices:
                        device = Device(
                            id=dev_id,
                            ip=ip,
                            hostname=info["hostname"],
                            status=DeviceStatus.ONLINE,
                            latency_ms=info["latency_ms"],
                            first_seen=datetime.utcnow(),
                            last_seen=datetime.utcnow(),
                        )
                        self.devices[dev_id] = device
                        self._add_alert(AlertSeverity.INFO, ip,
                                        f"New device discovered: {ip}")
                    else:
                        if info["hostname"]:
                            self.devices[dev_id].hostname = info["hostname"]

                # Mark devices not seen in scan as offline
                for dev_id, device in self.devices.items():
                    if device.ip not in found_ips:
                        if device.status != DeviceStatus.OFFLINE:
                            device.status = DeviceStatus.OFFLINE
                            self._add_alert(
                                AlertSeverity.WARNING, device.ip,
                                f"Device went offline: {device.ip}"
                            )

                await self._broadcast("scan_complete", self._full_state())
            except Exception as e:
                logger.exception(f"Scan loop error: {e}")

            await asyncio.sleep(settings.scan_interval)

    # ------------------------------------------------------------------ #
    # Ping loop — polls all known devices for latency
    # ------------------------------------------------------------------ #

    async def _ping_loop(self):
        await asyncio.sleep(2)   # let scan run first
        while True:
            try:
                if self.devices:
                    ips = [d.ip for d in self.devices.values()]
                    results = await ping_multiple(ips, timeout=settings.ping_timeout)
                    now = datetime.utcnow()

                    for dev_id, device in self.devices.items():
                        latency = results.get(device.ip)
                        ping_result = PingResult(
                            latency_ms=latency,
                            timestamp=now,
                            success=latency is not None,
                        )

                        # Maintain capped ping history
                        if len(device.ping_history) >= PING_HISTORY_MAX:
                            device.ping_history.pop(0)
                        device.ping_history.append(ping_result)

                        self._update_device_status(device, latency, now)

                await self._broadcast("ping_update", {
                    "devices": [d.model_dump(mode="json") for d in self.devices.values()]
                })
            except Exception as e:
                logger.exception(f"Ping loop error: {e}")

            await asyncio.sleep(settings.ping_interval)

    def _update_device_status(
        self, device: Device, latency: Optional[float], now: datetime
    ):
        if latency is not None:
            device.latency_ms = latency
            device.last_seen = now

        # Calculate packet loss over last 20 pings
        recent = device.ping_history[-20:]
        if recent:
            failed = sum(1 for p in recent if not p.success)
            device.packet_loss = round((failed / len(recent)) * 100, 1)

        # Calculate uptime % over all history
        if device.ping_history:
            successes = sum(1 for p in device.ping_history if p.success)
            device.uptime_pct = round(
                (successes / len(device.ping_history)) * 100, 1
            )

        # Determine status
        if latency is None:
            if device.status == DeviceStatus.ONLINE:
                device.status = DeviceStatus.OFFLINE
                self._add_alert(
                    AlertSeverity.WARNING, device.ip,
                    f"Device unreachable: {device.ip}"
                )
        elif device.packet_loss >= settings.packet_loss_warning:
            if device.status != DeviceStatus.UNSTABLE:
                device.status = DeviceStatus.UNSTABLE
                self._add_alert(
                    AlertSeverity.WARNING, device.ip,
                    f"High packet loss ({device.packet_loss}%) on {device.ip}"
                )
        elif latency >= settings.latency_critical_ms:
            if device.status != DeviceStatus.UNSTABLE:
                device.status = DeviceStatus.UNSTABLE
                self._add_alert(
                    AlertSeverity.CRITICAL, device.ip,
                    f"Critical latency {latency:.0f}ms on {device.ip}"
                )
        elif latency >= settings.latency_warning_ms:
            self._add_alert(
                AlertSeverity.WARNING, device.ip,
                f"High latency {latency:.0f}ms on {device.ip}",
                dedup_window=timedelta(minutes=5),
            )
            device.status = DeviceStatus.UNSTABLE
        else:
            if device.status != DeviceStatus.ONLINE:
                device.status = DeviceStatus.ONLINE
                self._add_alert(
                    AlertSeverity.INFO, device.ip,
                    f"Device back online: {device.ip}"
                )

    # ------------------------------------------------------------------ #
    # Bandwidth loop — samples host interface I/O
    # ------------------------------------------------------------------ #

    async def _bandwidth_loop(self):
        while True:
            try:
                counters = psutil.net_io_counters()
                now = datetime.utcnow()

                if self._prev_net_counters and self._prev_net_time:
                    elapsed = (now - self._prev_net_time).total_seconds()
                    if elapsed > 0:
                        sent_bytes = counters.bytes_sent - self._prev_net_counters.bytes_sent
                        recv_bytes = counters.bytes_recv - self._prev_net_counters.bytes_recv

                        snapshot = BandwidthSnapshot(
                            timestamp=now,
                            bytes_sent=counters.bytes_sent,
                            bytes_recv=counters.bytes_recv,
                            mbps_sent=round((sent_bytes * 8) / (elapsed * 1_000_000), 3),
                            mbps_recv=round((recv_bytes * 8) / (elapsed * 1_000_000), 3),
                        )
                        self.bandwidth_history.append(snapshot)
                        await self._broadcast("bandwidth_update", snapshot.model_dump(mode="json"))

                self._prev_net_counters = counters
                self._prev_net_time = now

            except Exception as e:
                logger.exception(f"Bandwidth loop error: {e}")

            await asyncio.sleep(settings.ping_interval)

    # ------------------------------------------------------------------ #
    # Alert helpers
    # ------------------------------------------------------------------ #

    def _add_alert(
        self,
        severity: AlertSeverity,
        ip: str,
        message: str,
        dedup_window: Optional[timedelta] = None,
    ):
        if dedup_window:
            cutoff = datetime.utcnow() - dedup_window
            for a in reversed(self.alerts):
                if a.device_ip == ip and a.message == message and a.timestamp > cutoff:
                    return   # duplicate — skip

        alert = Alert(
            id=str(uuid.uuid4()),
            severity=severity,
            device_ip=ip,
            message=message,
        )
        self.alerts.append(alert)
        # Non-blocking broadcast (fire and forget)
        asyncio.create_task(
            self._broadcast("alert", alert.model_dump(mode="json"))
        )

    # ------------------------------------------------------------------ #
    # Snapshots
    # ------------------------------------------------------------------ #

    def _full_state(self) -> dict:
        return {
            "summary": self.get_summary().model_dump(mode="json"),
            "devices": [d.model_dump(mode="json") for d in self.devices.values()],
            "alerts": [a.model_dump(mode="json") for a in self.alerts],
            "bandwidth_history": [
                b.model_dump(mode="json") for b in self.bandwidth_history
            ],
        }

    def get_summary(self) -> NetworkSummary:
        devices = list(self.devices.values())
        online = [d for d in devices if d.status == DeviceStatus.ONLINE]
        offline = [d for d in devices if d.status == DeviceStatus.OFFLINE]
        unstable = [d for d in devices if d.status == DeviceStatus.UNSTABLE]
        latencies = [d.latency_ms for d in online if d.latency_ms is not None]
        active_alerts = sum(1 for a in self.alerts if not a.acknowledged)

        return NetworkSummary(
            total_devices=len(devices),
            online_devices=len(online),
            offline_devices=len(offline),
            unstable_devices=len(unstable),
            avg_latency_ms=round(sum(latencies) / len(latencies), 2) if latencies else None,
            bandwidth=self.bandwidth_history[-1] if self.bandwidth_history else None,
            active_alerts=active_alerts,
        )


# Singleton — shared across route handlers
monitor = MonitorService()
