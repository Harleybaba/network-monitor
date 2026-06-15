import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.services.monitor import monitor
from app.routes import devices, metrics, alerts, ws

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.app_name} …")
    task = asyncio.create_task(monitor.start())
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass
    logger.info("Monitor stopped.")


app = FastAPI(
    title=settings.app_name,
    description="Real-time network monitoring API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(devices.router)
app.include_router(metrics.router)
app.include_router(alerts.router)
app.include_router(ws.router)


@app.get("/")
async def root():
    return {"name": settings.app_name, "status": "running", "version": "1.0.0"}


@app.get("/health")
async def health():
    summary = monitor.get_summary()
    return {"status": "ok", "devices": summary.total_devices}
