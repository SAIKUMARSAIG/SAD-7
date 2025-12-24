from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.api.v1.api import api_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for development flexibility
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.staticfiles import StaticFiles
import os

app.include_router(api_router, prefix=settings.API_V1_STR)

# Mount Static Files
# __file__ = backend/app/main.py
# 1 up = backend/app
# 2 up = backend
static_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "backend", "static")
if not os.path.exists(static_dir):
    static_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "static") # Fallback or dev

# Let's be explicit based on project structure d:/Major/Major1/backend/static
base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
backend_static = os.path.join(base_dir, "backend", "static")

if not os.path.exists(backend_static):
    os.makedirs(backend_static)

app.mount("/static", StaticFiles(directory=backend_static), name="static")

@app.get("/")
def read_root():
    return {"message": "Intelligent Smart Attendance System API"}
