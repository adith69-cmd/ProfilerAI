import os
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from services.resume_parser import extract_resume_text
from services.ai_service import (
    analyze_resume,
    generate_interview_questions
)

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
        "analysis": analysis
    }


@app.post("/generate-questions")
async def generate_questions(file: UploadFile = File(...)):

    if not _is_allowed(file.filename):
        return {"error": "Only PDF and DOCX resumes are allowed"}

    file_location = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_location, "wb") as f:
        f.write(await file.read())

    extracted_text = extract_resume_text(file_location)

    questions = generate_interview_questions(extracted_text)

    return {
        "message": "Questions generated successfully",
        "questions": questions
    }