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


@app.get("/")
def home():
    return {"message": "AI Interview Platform Backend Running"}


@app.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)):

    if not file.filename.endswith(".pdf"):
        return {"error": "Only PDF resumes are allowed"}

    file_location = f"uploads/{file.filename}"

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

    if not file.filename.endswith(".pdf"):
        return {"error": "Only PDF resumes are allowed"}

    file_location = f"uploads/{file.filename}"

    with open(file_location, "wb") as f:
        f.write(await file.read())

    extracted_text = extract_resume_text(file_location)

    questions = generate_interview_questions(extracted_text)

    return {
        "message": "Questions generated successfully",
        "questions": questions
    }