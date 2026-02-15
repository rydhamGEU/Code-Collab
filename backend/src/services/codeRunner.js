/**
 * Secure code execution using Node.js vm module.
 * No filesystem, no network, timeout enforced.
 * For production at scale, consider isolated-vm or container-based runners.
 */

import vm from "vm";
import { runWithJudge0 } from "./judge0.js";

const DEFAULT_TIMEOUT_MS = 5000;

/**

/**
 * Run code with given language and inputs.
 * Returns { stdout, stderr, error, timedOut }.
 */
export async function runCode(
  code,
  language,
  stdin = "",
  timeLimitMs = DEFAULT_TIMEOUT_MS,
) {
  // Use Judge0 for supported languages
  const supported = ["javascript", "python", "cpp", "java"];
  if (supported.includes(language)) {
    return await runWithJudge0(code, language, stdin, timeLimitMs);
  }
  // Fallback: Only JS via local VM
  if (language === "javascript") {
    return runJavaScript(code, stdin, timeLimitMs);
  }
  return {
    stdout: "",
    stderr: "",
    error: `Unsupported language: ${language}`,
    timedOut: false,
  };
}

function runJavaScript(code, stdin, timeLimitMs) {
  const result = { stdout: "", stderr: "", error: null, timedOut: false };
  const inputLines = (stdin || "").trim().split("\n");
  const __lines = [];
  const sandbox = {
    __lines,
    __inputLines: inputLines,
    __inputIndex: 0,
    readline() {
      return this.__inputLines[this.__inputIndex++] ?? "";
    },
    console: {
      log: (...args) => __lines.push(args.map(String).join(" ")),
      error: (...args) => __lines.push(args.map(String).join(" ")),
      warn: (...args) => __lines.push(args.map(String).join(" ")),
    },
    process: undefined,
    require: undefined,
    global: undefined,
    module: undefined,
    __dirname: undefined,
    __filename: undefined,
  };

  const wrapped = `
    (function() {
      const readline = () => __inputLines[__inputIndex++] ?? '';
      ${code}
      return __lines.join('\\n');
    })();
  `;

  try {
    const context = vm.createContext(sandbox);
    const script = new vm.Script(wrapped);
    const out = script.runInContext(context, { timeout: timeLimitMs });
    result.stdout = out != null ? String(out) : __lines.join("\n");
  } catch (err) {
    if (err.message && err.message.includes("Script execution timed out")) {
      result.timedOut = true;
      result.error = "Execution timed out";
    } else {
      result.error = err.message || String(err);
    }
  }
  return result;
}

/**
 * Execute against one test case (stdin = test input).
 */
export async function runSingleTest(
  code,
  language,
  testInput,
  timeLimitMs = DEFAULT_TIMEOUT_MS,
) {
  const run = await runCode(code, language, testInput, timeLimitMs);
  return {
    ...run,
    passed: false, // Caller compares stdout to expected
  };
}
