import google.generativeai as genai
import json


import os
from dotenv import load_dotenv

load_dotenv()

genai.configure(
    api_key=os.getenv("GEMINI_API_KEY")
)


model = genai.GenerativeModel("gemini-2.5-flash")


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

    response = model.generate_content(prompt)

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

   response = model.generate_content(prompt)

   return response.text