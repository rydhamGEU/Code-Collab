import express from "express";
import { Problem } from "../models/Problem.js";
import { authenticate } from "../middleware/auth.js";
import { runCode } from "../services/codeRunner.js";
import { analyzeCode } from "../services/aiFeedback.js";

const router = express.Router();

// POST /api/run - run with sample tests only
router.post("/", authenticate, async (req, res) => {
  try {
    const { code, language, problemId } = req.body;
    if (!code || !language) {
      return res.status(400).json({ message: "code and language required" });
    }

    let tests = [];
    let timeLimit = 5000;
    if (problemId) {
      const problem = await Problem.findById(problemId)
        .select("sampleTestCases timeLimit")
        .lean();
      if (problem) {
        tests = problem.sampleTestCases || [];
        timeLimit = problem.timeLimit || 5000;
      }
    }

    const results = [];
    let stdout = "";
    let stderr = "";
    let error = null;
    let timedOut = false;

    if (tests.length === 0) {
      const run = await runCode(code, language, "", timeLimit);
      stdout = run.stdout;
      stderr = run.stderr;
      error = run.error;
      timedOut = run.timedOut;
      results.push({
        passed: !run.error && !run.timedOut,
        actualOutput: run.stdout,
        expectedOutput: "(no test)",
      });
    } else {
      for (const test of tests) {
        const run = await runCode(code, language, test.input, timeLimit);
        const passed =
          !run.error &&
          !run.timedOut &&
          normalize(run.stdout) === normalize(test.expectedOutput);
        results.push({
          passed,
          actualOutput: run.stdout || run.error || "",
          expectedOutput: test.expectedOutput,
        });
        if (run.error) error = run.error;
        if (run.timedOut) timedOut = true;
      }
    }

    const passedCount = results.filter((r) => r.passed).length;
    const aiFeedback = req.body.includeFeedback
      ? await analyzeCode(code, req.body.language || "javascript")
      : null;

    res.json({
      status: timedOut
        ? "tle"
        : error
          ? "re"
          : passedCount === results.length
            ? "ac"
            : "wa",
      passed: passedCount,
      total: results.length,
      output: stdout,
      error: error || null,
      timedOut,
      tests: results,
      aiFeedback,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Run failed" });
  }
});

function normalize(s) {
  return (s || "").trim().replace(/\r\n/g, "\n").replace(/\s+/g, " ").trim();
}

export default router;
