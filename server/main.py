import os
from dotenv import load_dotenv

load_dotenv(override=True)

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from services.resume_parser import extract_resume_text
from services.ai_service import (
    analyze_resume,
    generate_interview_questions,
)
from services.retrieval_service import retrieve_references
from services.local_llm import generate_questions_v2

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = (".pdf", ".docx")


def _is_allowed(filename: str) -> bool:
    return bool(filename) and filename.lower().endswith(ALLOWED_EXTENSIONS)


# --------------------------------------------------------------- skill vocab

# Canonical display names — keys are the lowercase match forms.
_SKILL_DISPLAY = {
    "python": "Python", "java": "Java", "javascript": "JavaScript",
    "typescript": "TypeScript", "c++": "C++", "c#": "C#",
    "go": "Go", "rust": "Rust", "ruby": "Ruby", "php": "PHP",
    "sql": "SQL", "kotlin": "Kotlin", "swift": "Swift", "scala": "Scala",
    "r": "R", "matlab": "MATLAB", "bash": "Bash",
    "react": "React", "next.js": "Next.js", "vue": "Vue",
    "angular": "Angular", "svelte": "Svelte", "tailwind": "Tailwind",
    "html": "HTML", "css": "CSS", "redux": "Redux", "vite": "Vite",
    "fastapi": "FastAPI", "flask": "Flask", "django": "Django",
    "express": "Express", "spring boot": "Spring Boot",
    "node.js": "Node.js", "graphql": "GraphQL", "rest api": "REST API",
    "grpc": "gRPC", "microservices": "Microservices",
    "pytorch": "PyTorch", "tensorflow": "TensorFlow",
    "scikit-learn": "scikit-learn", "pandas": "Pandas", "numpy": "NumPy",
    "hugging face": "Hugging Face", "transformers": "Transformers",
    "llm": "LLM", "rag": "RAG", "nlp": "NLP",
    "computer vision": "Computer Vision", "xgboost": "XGBoost",
    "qlora": "QLoRA", "lora": "LoRA", "peft": "PEFT",
    "sentence-transformers": "Sentence-Transformers",
    "opencv": "OpenCV", "mediapipe": "MediaPipe",
    "postgresql": "PostgreSQL", "mysql": "MySQL", "mongodb": "MongoDB",
    "redis": "Redis", "sqlite": "SQLite", "elasticsearch": "Elasticsearch",
    "docker": "Docker", "kubernetes": "Kubernetes", "aws": "AWS",
    "gcp": "GCP", "azure": "Azure", "terraform": "Terraform",
    "ci/cd": "CI/CD", "github actions": "GitHub Actions",
    "git": "Git", "linux": "Linux", "nginx": "Nginx",
    "streamlit": "Streamlit", "langchain": "LangChain",
    "langgraph": "LangGraph", "gemini": "Gemini", "openai": "OpenAI",
    "pca": "PCA", "gradient boosting": "Gradient Boosting", "shap": "SHAP",
}

_KNOWN_SKILLS = list(_SKILL_DISPLAY.keys())


def _extract_skills(text: str) -> list[str]:
    """Keyword extraction from resume text. Tech-domain only."""
    lower = text.lower()
    seen: set[str] = set()
    out: list[str] = []
    for skill in _KNOWN_SKILLS:
        if skill in lower and skill not in seen:
            seen.add(skill)
            out.append(_SKILL_DISPLAY[skill])
    return out[:20]


# ------------------------------------------------------------------- routes

@app.get("/")
def home():
    return {"message": "AI Interview Platform Backend Running"}


@app.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)):
    if not _is_allowed(file.filename):
        return {"error": "Only PDF and DOCX resumes are allowed"}

    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as f:
        f.write(await file.read())

    extracted_text = extract_resume_text(file_location)
    analysis = analyze_resume(extracted_text)

    return {
        "message": "Resume uploaded successfully",
        "filename": file.filename,
        "analysis": analysis,
    }


@app.post("/generate-questions")
async def generate_questions(file: UploadFile = File(...)):
    """v1: Gemini. Kept for backwards compatibility."""
    if not _is_allowed(file.filename):
        return {"error": "Only PDF and DOCX resumes are allowed"}

    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as f:
        f.write(await file.read())

    extracted_text = extract_resume_text(file_location)
    questions = generate_interview_questions(extracted_text)

    return {
        "message": "Questions generated successfully",
        "questions": questions,
    }


@app.post("/generate-questions-v2")
async def generate_questions_v2_endpoint(file: UploadFile = File(...)):
    """v2: BM25 retrieval + fine-tuned Qwen2.5-1.5B. No Gemini dependency."""
    if not _is_allowed(file.filename):
        return {"error": "Only PDF and DOCX resumes are allowed"}

    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as f:
        f.write(await file.read())

    extracted_text = extract_resume_text(file_location)

    skills = _extract_skills(extracted_text)
    if not skills:
        return {
            "error": "No recognised tech skills found in resume.",
            "message": (
                "v2 currently supports software/AI/engineering resumes only. "
                "Skill extraction uses a hardcoded tech keyword list."
            ),
        }

    profile = {
        "role": "Software Engineer",
        "years": 3,
        "skills": skills,
    }

    query = " ".join(skills)
    references = retrieve_references(query, k=3)

    raw = generate_questions_v2(profile, references)

    return {
        "message": "Questions generated (v2)",
        "profile": profile,
        "skills_extracted": skills,
        "references": references,
        "raw_output": raw,
    }