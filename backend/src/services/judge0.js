// Judge0 API integration for multi-language code execution
import axios from "axios";

const JUDGE0_URL =
  "https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true";
const JUDGE0_HEADERS = {
  "content-type": "application/json",
  "X-RapidAPI-Key": process.env.JUDGE0_API_KEY,
  "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
};

const languageMap = {
  javascript: 63, // Node.js
  python: 71, // Python 3
  cpp: 54, // C++ (GCC 9.2.0)
  java: 62, // Java (OpenJDK 13.0.1)
};

export async function runWithJudge0(
  code,
  language,
  stdin = "",
  timeLimitMs = 5000,
) {
  const language_id = languageMap[language];
  if (!language_id) {
    return {
      stdout: "",
      stderr: "",
      error: "Unsupported language",
      timedOut: false,
    };
  }
  try {
    const res = await axios.post(
      JUDGE0_URL,
      {
        source_code: code,
        language_id,
        stdin,
        cpu_time_limit: Math.ceil(timeLimitMs / 1000),
      },
      { headers: JUDGE0_HEADERS },
    );
    const { stdout, stderr, compile_output, message, status } = res.data;
    let error = null;
    if (status && status.id !== 3) {
      error = compile_output || message || stderr || "Runtime/Compile Error";
    }
    return {
      stdout: stdout || "",
      stderr: stderr || "",
      error,
      timedOut: status && status.id === 5,
    };
  } catch (err) {
    return {
      stdout: "",
      stderr: "",
      error: err.message || "Judge0 error",
      timedOut: false,
    };
  }
}
