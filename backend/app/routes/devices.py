from fastapi import APIRouter, HTTPException
from app.services.monitor import monitor
from app.models.schemas import Device

router = APIRouter(prefix="/api/devices", tags=["devices"])


@router.get("/", response_model=list[Device])
async def list_devices():
    return list(monitor.devices.values())


@router.get("/{device_id}", response_model=Device)
async def get_device(device_id: str):
    device = monitor.devices.get(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device


@router.delete("/{device_id}")
async def remove_device(device_id: str):
    """Manually remove a device from the registry."""
    if device_id not in monitor.devices:
        raise HTTPException(status_code=404, detail="Device not found")
    del monitor.devices[device_id]
    return {"message": f"Device {device_id} removed"}
