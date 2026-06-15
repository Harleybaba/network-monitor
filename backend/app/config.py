from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "NetWatch"
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    # Network scanning config
    scan_interval: int = 30           # seconds between full scans
    ping_interval: int = 5            # seconds between ping polls
    network_range: str = "192.168.1"  # first three octets
    ping_timeout: float = 1.0         # seconds
    ping_count: int = 1

    # Alert thresholds
    latency_warning_ms: float = 100.0
    latency_critical_ms: float = 300.0
    packet_loss_warning: float = 10.0  # percent
    max_alerts: int = 200

    class Config:
        env_file = ".env"


settings = Settings()
