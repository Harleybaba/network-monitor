from fastapi import APIRouter, HTTPException
from app.services.monitor import monitor
from app.models.schemas import Alert

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("/", response_model=list[Alert])
async def list_alerts(severity: str | None = None, limit: int = 100):
    alerts = list(monitor.alerts)
    if severity:
        alerts = [a for a in alerts if a.severity == severity]
    return sorted(alerts, key=lambda a: a.timestamp, reverse=True)[:limit]


@router.patch("/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str):
    for alert in monitor.alerts:
        if alert.id == alert_id:
            alert.acknowledged = True
            return {"message": "Alert acknowledged"}
    raise HTTPException(status_code=404, detail="Alert not found")


@router.delete("/acknowledge-all")
async def acknowledge_all():
    for alert in monitor.alerts:
        alert.acknowledged = True
    return {"message": f"All alerts acknowledged"}
