# ProfilerAI
**Live demo:** https://your-vercel-url.vercel.app
**Backend:** https://profilerai.onrender.com

**AI-powered resume analysis and interview preparation assistant.**

ProfilerAI helps job seekers understand their resume and prepare for interviews using AI. Users submit their resume, receive personalized analysis, and generate interview questions tailored to their background.

## Features

- **AI Resume Analysis** — Extracts candidate strengths and areas for improvement from resume content
- **Personalized Feedback** — Generates feedback based on the user's profile and experience
- **Interview Question Generation** — Produces technical, project, and HR questions tailored to the candidate
- **LLM-Powered** — Uses Google's Gemini model for all analysis and generation

## How It Works

Resume / User Information
        ↓
    ProfilerAI (FastAPI backend)
        ↓
    Gemini API Analysis
        ↓
  ┌──────────────────────┐
  │ Resume Insights       │
  │ Personalized Feedback │
  │ Interview Questions   │
  └──────────────────────┘

## Tech Stack

- **Python** — core language
- **FastAPI** — REST backend for resume upload, analysis, and question generation
- **React** — frontend interface
- **Google Gemini API** — LLM for resume analysis, feedback, and question generation
- **REST APIs** — communication between frontend and backend
- **Git / GitHub** — version control

## Motivation

Job seekers often struggle to understand how effectively their resume represents their skills and how to prepare for interviews based on their own experience. ProfilerAI explores how generative AI can make this process more personalized by directly connecting resume content to feedback and interview preparation.

## Future Improvements

- Resume scoring and benchmarking against role requirements
- Job-description-to-resume matching
- Structured multi-turn interview sessions
- Answer evaluation and follow-up question generation
- Improved personalization based on user feedback

## Project Status

Ongoing — actively being developed as a practical AI career assistant.

---

**Built with Python + FastAPI + React + Gemini AI**

### Deployment note
HF serverless Inference API does not support PEFT adapters directly
(returns "not a chat model"). The v2 endpoint runs the merged model
locally via `transformers` + `peft`. For S10 the deployed demo uses a
HuggingFace Space with the same code path, running on the free CPU tier.
