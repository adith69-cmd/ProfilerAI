import { useState, useRef } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Copy, Check, RotateCcw, X } from "lucide-react";
import clsx from "clsx";

const API_BASE =import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const ALLOWED = [".pdf", ".docx"];

const STAGES = {
  IDLE: "idle",
  ANALYZING: "analyzing",
  QUESTIONING: "questioning",
  DONE: "done",
  ERROR: "error",
};

export default function App() {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [questions, setQuestions] = useState("");
  const [stage, setStage] = useState(STAGES.IDLE);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);

  const isLoading =
    stage === STAGES.ANALYZING || stage === STAGES.QUESTIONING;

  const isAllowed = (name) =>
    ALLOWED.some((ext) => name.toLowerCase().endsWith(ext));

  const reset = () => {
    setFile(null);
    setAnalysis(null);
    setQuestions("");
    setStage(STAGES.IDLE);
    setError("");
    setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;
    if (!isAllowed(selectedFile.name)) {
      setError("Only PDF and DOCX files are supported.");
      setStage(STAGES.ERROR);
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("File exceeds 10 MB.");
      setStage(STAGES.ERROR);
      return;
    }

    setFile(selectedFile);
    setError("");
    setAnalysis(null);
    setQuestions("");
    setStage(STAGES.ANALYZING);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const analysisRes = await axios.post(
        `${API_BASE}/upload-resume`,
        formData
      );
      setAnalysis(analysisRes.data.analysis);
      setStage(STAGES.QUESTIONING);

      const questionsRes = await axios.post(
        `${API_BASE}/generate-questions`,
        formData
      );
      setQuestions(questionsRes.data.questions);
      setStage(STAGES.DONE);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.error ||
          "Something went wrong. Confirm the backend is running."
      );
      setStage(STAGES.ERROR);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleUpload(f);
  };

  const copyAll = async () => {
    if (!questions) return;
    await navigator.clipboard.writeText(questions);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const questionList = questions
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean);

  const today = new Date();
  const dateStr = `${String(today.getDate()).padStart(2, "0")}.${String(
    today.getMonth() + 1
  ).padStart(2, "0")}.${today.getFullYear()}`;

  return (
    <div className="min-h-screen relative">
      {/* Background layers */}
      <div className="bg-halftone" />
      <div className="bg-fade" />
      <div className="bg-grain" />

      {/* Content */}
      <main className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-16">
        <div className="paper p-6 sm:p-10 md:p-14">
          {/* Top archive bar */}
          <div className="flex items-center justify-between mb-10 pb-4 rule-soft">
            <span className="mono">archv/insight · pf-ai / arc 001</span>
            <span className="mono">{dateStr}</span>
          </div>

          {/* Hero */}
          <div className="mb-14">
            <div className="bracket-frame mb-8">
              <span className="bracket-dot tl" />
              <span className="bracket-dot tr" />
              <span className="bracket-dot bl" />
              <span className="bracket-dot br" />
              <h1 className="display">ProfilerAI.</h1>
            </div>

            <p className="subtitle mb-10">
              AI &amp; interview preparation.
            </p>

            {/* Meta grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-10 gap-y-5 mb-8">
              <div>
                <div className="archive-label-sub mb-1.5">category:</div>
                <div className="archive-body-tight">
                  Generative AI · Career tooling
                </div>
              </div>
              <div>
                <div className="archive-label-sub mb-1.5">stack:</div>
                <div className="archive-body-tight">
                  FastAPI · React · Gemini API
                </div>
              </div>
              <div>
                <div className="archive-label-sub mb-1.5">status:</div>
                <div className="archive-body-tight">
                  Operational · Cloud deployed
                </div>
              </div>
            </div>

            <div className="rule" />
          </div>

          {/* Background paragraph */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-14">
            <div className="md:col-span-3">
              <div className="archive-label">Background:</div>
            </div>
            <div className="md:col-span-9">
              <p className="archive-body">
                Most candidates don't know how their resume reads to a
                recruiter, or which questions their own experience will invite.
                This tool parses a resume, extracts the skills and projects a
                hiring manager would notice, and generates a targeted interview
                set — technical, project-based, and behavioural — calibrated to
                the candidate's own background.
              </p>
            </div>
          </div>

          {/* Step indicator */}
          <StepIndicator stage={stage} />

          {/* Error */}
          <AnimatePresence>
            {stage === STAGES.ERROR && error && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-6 flex items-start gap-3 border-2 border-[#0a0a0a] px-4 py-3"
              >
                <span className="archive-label pt-0.5">Error /</span>
                <p className="flex-1 archive-body-tight">{error}</p>
                <button
                  onClick={reset}
                  className="text-[#0a0a0a] hover:opacity-60 transition-opacity"
                >
                  <X size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Upload */}
          {stage === STAGES.IDLE && (
            <div className="mt-8">
              <div
                onDrop={onDrop}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onClick={() => inputRef.current?.click()}
                className={clsx(
                  "dropzone cursor-pointer py-16 px-6 text-center",
                  dragging && "active"
                )}
              >
                <div className="drop-label mb-4">Drop your resume.</div>
                <p className="archive-body-tight mb-6">
                  or click to browse · PDF or DOCX · up to 10 MB
                </p>
                <div className="inline-flex items-center gap-2 archive-meta">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0a0a0a] animate-pulse" />
                  <span>Awaiting input</span>
                </div>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx"
                hidden
                onChange={(e) => handleUpload(e.target.files?.[0])}
              />
            </div>
          )}

          {/* File chip */}
          {file && stage !== STAGES.IDLE && (
            <div className="mt-8 flex items-center justify-between border border-[#0a0a0a]/30 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="archive-label-sub">File /</span>
                <span className="archive-body-tight truncate">{file.name}</span>
                <span className="archive-meta">
                  {(file.size / 1024).toFixed(0)} KB
                </span>
              </div>
              {!isLoading && (
                <button
                  onClick={reset}
                  className="archive-meta flex items-center gap-1 hover:text-[#0a0a0a] transition-colors"
                >
                  <RotateCcw size={11} />
                  Replace
                </button>
              )}
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="mt-10">
              <div className="flex items-center gap-2 mb-6">
                <Loader2 size={13} className="animate-spin text-[#0a0a0a]" />
                <span className="archive-meta">
                  {stage === STAGES.ANALYZING
                    ? "Analyzing resume via Gemini…"
                    : "Generating interview questions…"}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="paper-inset p-5 h-40">
                    <div className="h-2.5 w-16 bg-[#0a0a0a]/15 mb-5 animate-pulse" />
                    <div className="space-y-2.5">
                      <div className="h-2 w-full bg-[#0a0a0a]/8 animate-pulse" />
                      <div className="h-2 w-4/5 bg-[#0a0a0a]/8 animate-pulse" />
                      <div className="h-2 w-3/5 bg-[#0a0a0a]/8 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Analysis */}
          <AnimatePresence>
            {analysis && (
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="mt-16"
              >
                <div className="rule mb-8" />

                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="heading">Resume analysis.</h2>
                  <span className="archive-label-sub">Section / 01</span>
                </div>

                <p className="archive-body mb-10 max-w-2xl">
                  Extracted signals that a technical interviewer would focus on
                  during a first-round screen.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <AnalysisCard
                    title="Skills"
                    count={analysis.skills?.length || 0}
                    items={analysis.skills}
                  />
                  <AnalysisCard
                    title="Projects"
                    count={analysis.projects?.length || 0}
                    items={analysis.projects}
                  />
                  <AnalysisCard
                    title="Technologies"
                    count={analysis.technologies?.length || 0}
                    items={analysis.technologies}
                  />
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Questions */}
          <AnimatePresence>
            {questions && (
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08 }}
                className="mt-20"
              >
                <div className="rule mb-8" />

                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="heading">Interview questions.</h2>
                  <span className="archive-label-sub">Section / 02</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 mb-10">
                  <p className="archive-body max-w-2xl">
                    {questionList.length} questions across technical, project,
                    and behavioural categories — generated from your resume.
                  </p>
                  <button
                    onClick={copyAll}
                    className="archive-meta flex items-center gap-1.5 hover:text-[#0a0a0a] transition-colors shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check size={12} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        Copy all
                      </>
                    )}
                  </button>
                </div>

                <div>
                  {questionList.map((q, i) => (
                    <QuestionRow key={i} index={i + 1} text={q} />
                  ))}
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Footer */}
          <div className="rule mt-20 mb-6" />
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span className="archive-meta">
              ProfilerAI / Built by{" "}
              <a
                href="https://github.com/adith69-cmd"
                target="_blank"
                rel="noreferrer"
                className="text-[#0a0a0a] underline decoration-dotted underline-offset-2 hover:decoration-solid"
              >
                Adith
              </a>{" "}
              · FastAPI + React + Gemini
            </span>
            <span className="archive-meta">
              Output is model-generated · Not professional advice
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ─── Sub-components ─── */

function StepIndicator({ stage }) {
  const steps = ["Upload", "Analyze", "Questions"];
  const currentIndex = {
    [STAGES.IDLE]: 0,
    [STAGES.ANALYZING]: 1,
    [STAGES.QUESTIONING]: 2,
    [STAGES.DONE]: 3,
    [STAGES.ERROR]: 0,
  }[stage] ?? 0;

  return (
    <div className="mt-12 mb-4 flex items-center gap-5 flex-wrap">
      {steps.map((s, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <div key={s} className="flex items-center gap-3">
            <span
              className={clsx(
                "step-marker",
                active && "active",
                done && "done"
              )}
            >
              {done ? "✓" : String(i + 1).padStart(2, "0")}
            </span>
            <span
              className={clsx(
                "archive-meta uppercase transition-colors",
                (done || active) && "text-[#0a0a0a]"
              )}
            >
              {s}
            </span>
            {i < steps.length - 1 && (
              <span className="w-10 h-px bg-[#0a0a0a]/20" />
            )}
          </div>
        );
      })}
    </div>
  );
}

function AnalysisCard({ title, count, items }) {
  const list = items && items.length ? items : [];
  return (
    <div className="paper-inset p-5">
      <div className="flex items-baseline justify-between mb-4">
        <span className="archive-label">{title}:</span>
        <span className="mono">{String(count).padStart(2, "0")}</span>
      </div>

      <div className="rule-hair mb-4" />

      {list.length === 0 ? (
        <p className="archive-meta italic">None detected</p>
      ) : (
        <ul className="space-y-2">
          {list.map((entry, i) => (
            <li key={i} className="archive-body-tight flex gap-2 leading-snug">
              <span className="text-[#0a0a0a] shrink-0">—</span>
              <span>{entry}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionRow({ index, text }) {
  const [copied, setCopied] = useState(false);

  const copy = async (e) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="group border-t border-[#0a0a0a]/15 py-4 flex items-start gap-4 hover:bg-[#f5ecd8]/60 transition-colors px-2 -mx-2">
      <span className="mono pt-1 w-7 shrink-0">
        {String(index).padStart(2, "0")}
      </span>
      <p className="flex-1 archive-body leading-relaxed">{text}</p>
      <button
        onClick={copy}
        className="opacity-0 group-hover:opacity-100 archive-meta hover:text-[#0a0a0a] transition-all shrink-0 pt-1"
        aria-label="Copy question"
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>
    </div>
  );
}
