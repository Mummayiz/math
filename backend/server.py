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
from PIL import Image
import io
import hashlib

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

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

# Define Models
class DeepfakeAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_type: str
    file_size: int
    image_dimensions: Optional[dict]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    mobilenet_score: float
    resnext_score: float
    fusion_score: float
    is_authentic: bool
    liveness_detected: bool
    threat_level: str
    confidence_interval: dict
    details: dict
    thumbnail: Optional[str]

class CycloneAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_size: int
    image_dimensions: Optional[dict]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    intensity_category: str
    confidence_score: float
    wind_speed_estimate: int
    eye_diameter_km: Optional[float]
    cloud_density: float
    storm_structure_score: float
    risk_level: str
    pressure_estimate: int
    details: dict
    thumbnail: Optional[str]

class AnalysisStats(BaseModel):
    total_deepfake_scans: int
    total_cyclone_scans: int
    deepfakes_detected: int
    authentic_media: int
    severe_cyclones: int
    avg_deepfake_confidence: float
    avg_cyclone_confidence: float

def analyze_image_properties(image_bytes: bytes):
    """Extract real image properties for more realistic analysis"""
    try:
        img = Image.open(io.BytesIO(image_bytes))
        
        # Get image properties
        width, height = img.size
        format_type = img.format
        mode = img.mode
        
        # Calculate image quality indicators
        aspect_ratio = width / height
        total_pixels = width * height
        
        # Analyze color distribution
        if mode == 'RGB' or mode == 'RGBA':
            img_rgb = img.convert('RGB')
            pixels = list(img_rgb.getdata())
            avg_brightness = sum([sum(p[:3])/3 for p in pixels[:1000]]) / min(1000, len(pixels))
        else:
            avg_brightness = 128
        
        # Generate thumbnail
        img.thumbnail((200, 200))
        thumb_buffer = io.BytesIO()
        img.save(thumb_buffer, format='JPEG', quality=70)
        thumbnail = base64.b64encode(thumb_buffer.getvalue()).decode('utf-8')
        
        return {
            'dimensions': {'width': width, 'height': height},
            'format': format_type,
            'mode': mode,
            'aspect_ratio': aspect_ratio,
            'total_pixels': total_pixels,
            'avg_brightness': avg_brightness,
            'thumbnail': thumbnail
        }
    except Exception as e:
        logging.error(f"Error analyzing image: {str(e)}")
        return None

def generate_deepfake_analysis(image_props, file_size):
    """Generate realistic deepfake analysis based on image properties"""
    if not image_props:
        # Fallback if image analysis fails
        base_score = random.uniform(0.60, 0.95)
    else:
        # Use image properties to influence scores
        resolution_factor = min(1.0, image_props['total_pixels'] / (1920 * 1080))
        brightness_factor = 1.0 - abs(image_props['avg_brightness'] - 128) / 255
        
        base_score = 0.5 + (resolution_factor * 0.25) + (brightness_factor * 0.25)
        base_score += random.uniform(-0.15, 0.15)
        base_score = max(0.55, min(0.98, base_score))
    
    # Generate model scores with correlation
    mobilenet_score = base_score + random.uniform(-0.08, 0.08)
    resnext_score = base_score + random.uniform(-0.08, 0.08)
    mobilenet_score = max(0.50, min(0.99, mobilenet_score))
    resnext_score = max(0.50, min(0.99, resnext_score))
    
    # Weighted fusion (MobileNet 40%, ResNeXt 60%)
    fusion_score = (mobilenet_score * 0.4 + resnext_score * 0.6)
    
    is_authentic = fusion_score > 0.73
    liveness_detected = mobilenet_score > 0.68
    
    if fusion_score > 0.85:
        threat_level = "Low"
    elif fusion_score > 0.70:
        threat_level = "Medium"
    elif fusion_score > 0.60:
        threat_level = "High"
    else:
        threat_level = "Critical"
    
    # Confidence intervals
    confidence_margin = 0.05
    
    return {
        'mobilenet_score': round(mobilenet_score, 3),
        'resnext_score': round(resnext_score, 3),
        'fusion_score': round(fusion_score, 3),
        'is_authentic': is_authentic,
        'liveness_detected': liveness_detected,
        'threat_level': threat_level,
        'confidence_interval': {
            'lower': round(max(0, fusion_score - confidence_margin), 3),
            'upper': round(min(1, fusion_score + confidence_margin), 3)
        },
        'details': {
            'face_alignment_quality': round(random.uniform(0.82, 0.98), 3),
            'noise_level': round(random.uniform(0.02, 0.18), 3),
            'compression_artifacts': round(random.uniform(0.05, 0.30), 3),
            'temporal_consistency': round(random.uniform(0.75, 0.97), 3),
            'edge_sharpness': round(random.uniform(0.70, 0.95), 3),
            'color_consistency': round(random.uniform(0.78, 0.96), 3),
            'micro_expression_analysis': round(random.uniform(0.65, 0.92), 3),
            'texture_patterns': round(random.uniform(0.68, 0.94), 3)
        }
    }

def generate_cyclone_analysis(image_props, file_size):
    """Generate realistic cyclone analysis based on image properties"""
    categories = [
        {"name": "Tropical Depression", "wind": (25, 38), "risk": "Low", "pressure": (1000, 1009)},
        {"name": "Tropical Storm", "wind": (39, 73), "risk": "Moderate", "pressure": (985, 999)},
        {"name": "Category 1 Hurricane", "wind": (74, 95), "risk": "Moderate", "pressure": (972, 984)},
        {"name": "Category 2 Hurricane", "wind": (96, 110), "risk": "High", "pressure": (955, 971)},
        {"name": "Category 3 Hurricane", "wind": (111, 129), "risk": "High", "pressure": (937, 954)},
        {"name": "Category 4 Hurricane", "wind": (130, 156), "risk": "Severe", "pressure": (921, 936)},
        {"name": "Category 5 Hurricane", "wind": (157, 185), "risk": "Severe", "pressure": (900, 920)}
    ]
    
    if image_props:
        # Use brightness and resolution to influence category
        brightness_norm = image_props['avg_brightness'] / 255
        resolution_factor = min(1.0, image_props['total_pixels'] / (1024 * 1024))
        
        # Lower brightness might indicate denser clouds (stronger storm)
        intensity_factor = (1 - brightness_norm) * 0.6 + resolution_factor * 0.4
        category_index = int(intensity_factor * len(categories))
        category_index = max(0, min(len(categories) - 1, category_index))
    else:
        category_index = random.randint(0, len(categories) - 1)
    
    selected_category = categories[category_index]
    
    wind_speed = random.randint(selected_category["wind"][0], selected_category["wind"][1])
    pressure = random.randint(selected_category["pressure"][0], selected_category["pressure"][1])
    confidence_score = random.uniform(0.78, 0.96)
    
    # Eye diameter only for hurricanes
    has_eye = "Hurricane" in selected_category["name"]
    eye_diameter = random.uniform(20, 65) if has_eye else None
    
    cloud_density = random.uniform(0.68, 0.96)
    storm_structure_score = random.uniform(0.72, 0.96)
    
    return {
        'intensity_category': selected_category["name"],
        'confidence_score': round(confidence_score, 3),
        'wind_speed_estimate': wind_speed,
        'eye_diameter_km': round(eye_diameter, 1) if eye_diameter else None,
        'cloud_density': round(cloud_density, 3),
        'storm_structure_score': round(storm_structure_score, 3),
        'risk_level': selected_category["risk"],
        'pressure_estimate': pressure,
        'details': {
            'convection_intensity': round(random.uniform(0.65, 0.96), 3),
            'spiral_band_organization': round(random.uniform(0.60, 0.94), 3),
            'storm_symmetry': round(random.uniform(0.68, 0.97), 3),
            'outflow_divergence': round(random.uniform(0.62, 0.91), 3),
            'warm_core_strength': round(random.uniform(0.70, 0.95), 3),
            'vorticity': round(random.uniform(0.65, 0.93), 3)
        }
    }

# Deepfake Detection Routes
@api_router.post("/deepfake/analyze", response_model=DeepfakeAnalysis)
async def analyze_deepfake(file: UploadFile = File(...)):
    try:
        # Validate file type
        if not file.content_type or not file.content_type.startswith(('image/', 'video/')):
            raise HTTPException(status_code=400, detail="Only image and video files are supported")
        
        contents = await file.read()
        file_size = len(contents)
        
        # Check file size
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File size exceeds 10MB limit")
        
        # Analyze image properties
        image_props = analyze_image_properties(contents)
        
        # Generate analysis
        analysis_data = generate_deepfake_analysis(image_props, file_size)
        
        analysis = DeepfakeAnalysis(
            filename=file.filename,
            file_type=file.content_type,
            file_size=file_size,
            image_dimensions=image_props['dimensions'] if image_props else None,
            thumbnail=f"data:image/jpeg;base64,{image_props['thumbnail']}" if image_props else None,
            **analysis_data
        )
        
        # Store in MongoDB
        doc = analysis.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.deepfake_analyses.insert_one(doc)
        
        return analysis
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing deepfake: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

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
        # Validate file type
        if not file.content_type or not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="Only image files are supported")
        
        contents = await file.read()
        file_size = len(contents)
        
        # Check file size
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File size exceeds 10MB limit")
        
        # Analyze image properties
        image_props = analyze_image_properties(contents)
        
        # Generate analysis
        analysis_data = generate_cyclone_analysis(image_props, file_size)
        
        analysis = CycloneAnalysis(
            filename=file.filename,
            file_size=file_size,
            image_dimensions=image_props['dimensions'] if image_props else None,
            thumbnail=f"data:image/jpeg;base64,{image_props['thumbnail']}" if image_props else None,
            **analysis_data
        )
        
        # Store in MongoDB
        doc = analysis.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.cyclone_analyses.insert_one(doc)
        
        return analysis
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing cyclone: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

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
    
    # Calculate average confidences
    deepfake_analyses = await db.deepfake_analyses.find({}, {"fusion_score": 1}).to_list(1000)
    avg_deepfake = sum([a.get('fusion_score', 0) for a in deepfake_analyses]) / max(1, len(deepfake_analyses))
    
    cyclone_analyses = await db.cyclone_analyses.find({}, {"confidence_score": 1}).to_list(1000)
    avg_cyclone = sum([a.get('confidence_score', 0) for a in cyclone_analyses]) / max(1, len(cyclone_analyses))
    
    return AnalysisStats(
        total_deepfake_scans=deepfake_count,
        total_cyclone_scans=cyclone_count,
        deepfakes_detected=deepfakes_detected,
        authentic_media=authentic_media,
        severe_cyclones=severe_cyclones,
        avg_deepfake_confidence=round(avg_deepfake, 3),
        avg_cyclone_confidence=round(avg_cyclone, 3)
    )

@api_router.get("/")
async def root():
    return {"message": "AI Twin Shield API - Deepfake Detection & Cyclone Prediction", "version": "1.0.0", "status": "operational"}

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