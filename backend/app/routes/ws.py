from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.monitor import monitor
import logging

logger = logging.getLogger(__name__)
router = APIRouter(tags=["websocket"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await monitor.connect(websocket)
    try:
        while True:
            # Keep the connection alive; client can send pings
            await websocket.receive_text()
    except WebSocketDisconnect:
        monitor.disconnect(websocket)
    except Exception as e:
        logger.warning(f"WebSocket error: {e}")
        monitor.disconnect(websocket)
