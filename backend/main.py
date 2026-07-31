from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="MindLens API")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TranscriptRequest(BaseModel):
    text: str

@app.get("/")
def read_root():
    return {"status": "MindLens API is running"}

@app.post("/api/analyze")
async def analyze_transcript(request: TranscriptRequest):
    # Mock analysis for now
    # We will split by sentences and return mock Model A and Model B outputs
    text = request.text
    sentences = [s.strip() for s in text.split('.') if s.strip()]
    
    results = []
    for s in sentences:
        # Simple mock logic
        emotion = "sadness" if "sad" in s.lower() else "joy" if "happy" in s.lower() else "neutral"
        condition = "Depression" if emotion == "sadness" else "Normal"
        distortion = ["Catastrophizing"] if "always" in s.lower() or "never" in s.lower() else []
        
        results.append({
            "text": s,
            "condition": condition,
            "condition_confidence": 0.85 if condition != "Normal" else 0.95,
            "emotion": emotion,
            "emotion_confidence": 0.90,
            "cognitive_distortion": distortion
        })
        
    return {
        "overall_risk_tier": "Low",
        "segments": results
    }
