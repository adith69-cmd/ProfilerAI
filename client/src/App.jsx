import { useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { UploadCloud } from "lucide-react";

function App() {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [questions, setQuestions] = useState("");
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;


    setFile(selectedFile);
    setLoading(true);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const analysisResponse = await axios.post(
        "http://127.0.0.1:8000/upload-resume",
        formData
      );

      setAnalysis(analysisResponse.data.analysis);

      const questionResponse = await axios.post(
        "http://127.0.0.1:8000/generate-questions",
        formData
      );

      setQuestions(questionResponse.data.questions);
    } catch (error) {
      console.error(error);
      alert("Upload failed");
    }

    setLoading(false);


  };

  return (<div className="min-h-screen bg-black text-white overflow-hidden relative">


    <motion.div
      animate={{
        x: [0, 50, 0],
        y: [0, 30, 0],
      }}
      transition={{
        duration: 10,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="absolute top-[-150px] left-[-150px] w-[700px] h-[700px] bg-cyan-500/20 blur-[220px] rounded-full"
    />

    <motion.div
      animate={{
        x: [0, -50, 0],
        y: [0, -30, 0],
      }}
      transition={{
        duration: 12,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="absolute bottom-[-150px] right-[-150px] w-[700px] h-[700px] bg-purple-500/20 blur-[220px] rounded-full"
    />

    <main className="relative z-10 px-6 py-12">

      <div className="max-w-6xl mx-auto">

        <div className="flex justify-center mb-6">
          <div className="glass px-5 py-2 text-sm text-gray-300">
            ✨ AI Powered Interview Assistant
          </div>
        </div>

        <div className="glass p-14 text-center">

          <h1 className="text-7xl md:text-8xl font-black mb-6">
            ProfilerAI
          </h1>

          <p className="text-gray-300 text-xl md:text-2xl max-w-3xl mx-auto leading-relaxed mb-12">
            Upload your resume and receive AI-powered interview analysis,
            personalized interview questions, and mock interview preparation.
          </p>

          <label
            className="
          glass
          glass-hover
          p-12
          cursor-pointer
          max-w-2xl
          mx-auto
          block
          "
          >
            <UploadCloud
              size={70}
              className="mx-auto mb-5 text-cyan-300"
            />

            <h3 className="text-2xl font-semibold">
              Upload Resume
            </h3>

            <p className="text-gray-400 mt-3">
              Click to upload PDF
            </p>

            <input
              type="file"
              accept=".pdf"
              hidden
              onChange={(e) =>
                handleUpload(e.target.files[0])
              }
            />
          </label>

          {loading && (
            <div className="mt-8 text-cyan-300">
              AI is analyzing your resume...
            </div>
          )}

          {file && (
            <div className="mt-6 text-gray-400">
              Selected File: {file.name}
            </div>
          )}

        </div>

        {analysis && (
          <div className="glass p-8 mt-8">

            <h2 className="text-3xl font-bold mb-6">
              Resume Analysis
            </h2>

            <div className="grid md:grid-cols-3 gap-6">

              <div className="glass p-6">
                <h3 className="text-cyan-300 text-xl font-bold mb-4">
                  Skills
                </h3>

                {analysis.skills?.map((skill, index) => (
                  <div key={index} className="mb-2">
                    {skill}
                  </div>
                ))}
              </div>

              <div className="glass p-6">
                <h3 className="text-purple-300 text-xl font-bold mb-4">
                  Projects
                </h3>

                {analysis.projects?.map((project, index) => (
                  <div key={index} className="mb-2">
                    {project}
                  </div>
                ))}
              </div>

              <div className="glass p-6">
                <h3 className="text-pink-300 text-xl font-bold mb-4">
                  Technologies
                </h3>

                {analysis.technologies?.map((tech, index) => (
                  <div key={index} className="mb-2">
                    {tech}
                  </div>
                ))}
              </div>

            </div>

          </div>
        )}

        {questions && (
          <div className="mt-8">

            <h2 className="text-4xl font-bold mb-6">
              Interview Questions
            </h2>

            <div className="grid gap-6">

              {questions
                .split("\n")
                .filter((q) => q.trim())
                .map((question, index) => (

                  <div
                    key={index}
                    className="glass p-6"
                  >

                    <h3 className="text-xl font-semibold mb-4">
                      {question}
                    </h3>

                    <textarea
                      className="
                      w-full
                      min-h-[120px]
                      bg-white/5
                      border
                      border-white/10
                      rounded-xl
                      p-4
                      text-white
                      outline-none
                    "
                      placeholder="Type your answer..."
                      value={answers[index] || ""}
                      onChange={(e) =>
                        setAnswers({
                          ...answers,
                          [index]: e.target.value,
                        })
                      }
                    />

                    <button
                      className="
                      mt-4
                      px-6
                      py-3
                      rounded-xl
                      bg-cyan-500
                      text-black
                      font-semibold
                    "
                    >
                      Evaluate Answer
                    </button>

                  </div>

                ))}

            </div>

          </div>
        )}

      </div>

    </main>

  </div>


  );
}

export default App;
