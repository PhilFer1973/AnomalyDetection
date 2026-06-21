from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    analytical_review,
    anomalies,
    dashboard,
    exports,
    ingestion,
    review,
    rules,
    uploads,
)
from app.core.config import settings


app = FastAPI(
    title="GL Anomaly Detection Review App",
    version="0.1.0",
    description="Local CFO/FD-grade finance-control workflow for GL anomaly review.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(uploads.router)
app.include_router(ingestion.router)
app.include_router(anomalies.router)
app.include_router(review.router)
app.include_router(analytical_review.router)
app.include_router(rules.router)
app.include_router(dashboard.router)
app.include_router(exports.router)


@app.get("/health", tags=["system"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "gl-anomaly-detection-backend"}
