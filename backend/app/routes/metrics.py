from fastapi import APIRouter
from app.services.monitor import monitor
from app.models.schemas import NetworkSummary, BandwidthSnapshot

router = APIRouter(prefix="/api/metrics", tags=["metrics"])


@router.get("/summary", response_model=NetworkSummary)
async def get_summary():
    return monitor.get_summary()


@router.get("/bandwidth", response_model=list[BandwidthSnapshot])
async def get_bandwidth_history(limit: int = 60):
    history = list(monitor.bandwidth_history)
    return history[-limit:]
