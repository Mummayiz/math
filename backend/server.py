from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import base64
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class DeepfakeAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_type: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    mobilenet_score: float
    resnext_score: float
    fusion_score: float
    is_authentic: bool
    liveness_detected: bool
    threat_level: str
    details: dict

class CycloneAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    intensity_category: str
    confidence_score: float
    wind_speed_estimate: int
    eye_diameter_km: Optional[float]
    cloud_density: float
    storm_structure_score: float
    risk_level: str
    details: dict

class AnalysisStats(BaseModel):
    total_deepfake_scans: int
    total_cyclone_scans: int
    deepfakes_detected: int
    authentic_media: int
    severe_cyclones: int

# Deepfake Detection Routes
@api_router.post("/deepfake/analyze", response_model=DeepfakeAnalysis)
async def analyze_deepfake(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        
        # Mock AI analysis simulating MobileNet + ResNeXt fusion
        mobilenet_score = random.uniform(0.65, 0.98)
        resnext_score = random.uniform(0.60, 0.96)
        fusion_score = (mobilenet_score * 0.4 + resnext_score * 0.6)
        
        is_authentic = fusion_score > 0.75
        liveness_detected = mobilenet_score > 0.70
        
        if fusion_score > 0.85:
            threat_level = "Low"
        elif fusion_score > 0.70:
            threat_level = "Medium"
        else:
            threat_level = "High"
        
        analysis = DeepfakeAnalysis(
            filename=file.filename,
            file_type=file.content_type,
            mobilenet_score=round(mobilenet_score, 3),
            resnext_score=round(resnext_score, 3),
            fusion_score=round(fusion_score, 3),
            is_authentic=is_authentic,
            liveness_detected=liveness_detected,
            threat_level=threat_level,
            details={
                "face_alignment_quality": round(random.uniform(0.80, 0.99), 2),
                "noise_level": round(random.uniform(0.01, 0.15), 2),
                "compression_artifacts": round(random.uniform(0.05, 0.25), 2),
                "temporal_consistency": round(random.uniform(0.75, 0.98), 2)
            }
        )
        
        # Store in MongoDB
        doc = analysis.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.deepfake_analyses.insert_one(doc)
        
        return analysis
    except Exception as e:
        logging.error(f"Error analyzing deepfake: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/deepfake/history", response_model=List[DeepfakeAnalysis])
async def get_deepfake_history(limit: int = 10):
    analyses = await db.deepfake_analyses.find({}, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    
    for analysis in analyses:
        if isinstance(analysis['timestamp'], str):
            analysis['timestamp'] = datetime.fromisoformat(analysis['timestamp'])
    
    return analyses

# Cyclone Prediction Routes
@api_router.post("/cyclone/analyze", response_model=CycloneAnalysis)
async def analyze_cyclone(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        
        # Mock CNN-based cyclone intensity prediction
        categories = [
            {"name": "Tropical Depression", "wind": 35, "risk": "Low"},
            {"name": "Tropical Storm", "wind": 55, "risk": "Moderate"},
            {"name": "Category 1 Hurricane", "wind": 85, "risk": "Moderate"},
            {"name": "Category 2 Hurricane", "wind": 105, "risk": "High"},
            {"name": "Category 3 Hurricane", "wind": 125, "risk": "High"},
            {"name": "Category 4 Hurricane", "wind": 145, "risk": "Severe"},
            {"name": "Category 5 Hurricane", "wind": 165, "risk": "Severe"}
        ]
        
        selected_category = random.choice(categories)
        confidence_score = random.uniform(0.75, 0.97)
        eye_diameter = random.uniform(15, 65) if "Hurricane" in selected_category["name"] else None
        cloud_density = random.uniform(0.65, 0.95)
        storm_structure_score = random.uniform(0.70, 0.96)
        
        analysis = CycloneAnalysis(
            filename=file.filename,
            intensity_category=selected_category["name"],
            confidence_score=round(confidence_score, 3),
            wind_speed_estimate=selected_category["wind"],
            eye_diameter_km=round(eye_diameter, 1) if eye_diameter else None,
            cloud_density=round(cloud_density, 3),
            storm_structure_score=round(storm_structure_score, 3),
            risk_level=selected_category["risk"],
            details={
                "convection_intensity": round(random.uniform(0.60, 0.95), 2),
                "spiral_band_organization": round(random.uniform(0.55, 0.92), 2),
                "central_pressure_estimate": random.randint(920, 1005),
                "storm_symmetry": round(random.uniform(0.65, 0.98), 2)
            }
        )
        
        # Store in MongoDB
        doc = analysis.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.cyclone_analyses.insert_one(doc)
        
        return analysis
    except Exception as e:
        logging.error(f"Error analyzing cyclone: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/cyclone/history", response_model=List[CycloneAnalysis])
async def get_cyclone_history(limit: int = 10):
    analyses = await db.cyclone_analyses.find({}, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    
    for analysis in analyses:
        if isinstance(analysis['timestamp'], str):
            analysis['timestamp'] = datetime.fromisoformat(analysis['timestamp'])
    
    return analyses

# Dashboard Stats
@api_router.get("/stats", response_model=AnalysisStats)
async def get_stats():
    deepfake_count = await db.deepfake_analyses.count_documents({})
    cyclone_count = await db.cyclone_analyses.count_documents({})
    
    deepfakes_detected = await db.deepfake_analyses.count_documents({"is_authentic": False})
    authentic_media = await db.deepfake_analyses.count_documents({"is_authentic": True})
    severe_cyclones = await db.cyclone_analyses.count_documents({"risk_level": "Severe"})
    
    return AnalysisStats(
        total_deepfake_scans=deepfake_count,
        total_cyclone_scans=cyclone_count,
        deepfakes_detected=deepfakes_detected,
        authentic_media=authentic_media,
        severe_cyclones=severe_cyclones
    )

@api_router.get("/")
async def root():
    return {"message": "AI Twin Shield API - Deepfake Detection & Cyclone Prediction"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()