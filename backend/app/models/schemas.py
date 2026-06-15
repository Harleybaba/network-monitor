from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class DeviceStatus(str, Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    UNSTABLE = "unstable"
    UNKNOWN = "unknown"


class AlertSeverity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class PingResult(BaseModel):
    latency_ms: Optional[float] = None   # None means timeout
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    success: bool = False


class Device(BaseModel):
    id: str                                      # e.g. "192-168-1-1"
    ip: str
    hostname: Optional[str] = None
    mac: Optional[str] = None
    status: DeviceStatus = DeviceStatus.UNKNOWN
    latency_ms: Optional[float] = None
    packet_loss: float = 0.0                     # percent 0-100
    ping_history: list[PingResult] = Field(default_factory=list)
    first_seen: datetime = Field(default_factory=datetime.utcnow)
    last_seen: Optional[datetime] = None
    uptime_pct: float = 100.0


class BandwidthSnapshot(BaseModel):
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    bytes_sent: int = 0
    bytes_recv: int = 0
    mbps_sent: float = 0.0
    mbps_recv: float = 0.0


class Alert(BaseModel):
    id: str
    severity: AlertSeverity
    device_ip: str
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    acknowledged: bool = False


class NetworkSummary(BaseModel):
    total_devices: int = 0
    online_devices: int = 0
    offline_devices: int = 0
    unstable_devices: int = 0
    avg_latency_ms: Optional[float] = None
    bandwidth: Optional[BandwidthSnapshot] = None
    active_alerts: int = 0


# WebSocket event shapes
class WSEvent(BaseModel):
    event: str
    data: dict
    timestamp: datetime = Field(default_factory=datetime.utcnow)
