import os
import json
from pathlib import Path

from dotenv import load_dotenv
from google import genai

# ---- Robust .env loading ----
HERE = Path(__file__).resolve().parent
CANDIDATES = [
    HERE / ".env",
    HERE.parent / ".env",
    Path.cwd() / ".env",
    Path.cwd().parent / ".env",
]

loaded_from = None
for p in CANDIDATES:
    if p.exists():
        load_dotenv(dotenv_path=p, override=True)
        loaded_from = str(p)
        break

# ---- Read key with fallbacks ----
key = (
    os.getenv("GEMINI_API_KEY")
    or os.getenv("GOOGLE_API_KEY")
    or os.getenv("API_KEY")
)

print("=" * 60)
print(f"[ai_service] .env loaded from : {loaded_from or 'NOT FOUND'}")
print(f"[ai_service] key present       : {bool(key)}")
if key:
    print(f"[ai_service] key prefix        : {key[:8]}...")
print("=" * 60)

if not key:
    raise RuntimeError(
        "No Gemini API key found. Create a file named exactly '.env' "
        "inside the server/ folder with the line:\n"
        "GEMINI_API_KEY=your-key-here"
    )

# ---- New SDK client ----
client = genai.Client(api_key=key)


def analyze_resume(resume_text):
    prompt = f"""
    Analyze the following resume.

    Return ONLY valid JSON.

    Format:

    {{
      "skills": [],
      "projects": [],
      "technologies": []
    }}

    Resume:
    {resume_text}
    """

    response = client.models.generate_content(
        model="gemini-3.6-flash",
        contents=prompt,
    )

    cleaned = (
        response.text
        .replace("```json", "")
        .replace("```", "")
        .strip()
    )

    return json.loads(cleaned)


def generate_interview_questions(resume_text):
    prompt = f"""
    You are a professional technical interviewer.

    Generate exactly:

    5 Technical Questions
    3 Project Questions
    2 HR Questions

    Return ONLY a numbered list.

    Example:

    1. What is React?
    2. Explain FastAPI.
    3. What challenges did you face in your project?

    Resume:
    {resume_text}
    """

    response = client.models.generate_content(
        model="gemini-3.6-flash",
        contents=prompt,
    )

    return response.text