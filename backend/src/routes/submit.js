import express from "express";
import { Problem } from "../models/Problem.js";
import { Submission } from "../models/Submission.js";
import { Contest } from "../models/Contest.js";
import { authenticate } from "../middleware/auth.js";
import { runCode } from "../services/codeRunner.js";
import { analyzeCode } from "../services/aiFeedback.js";

const router = express.Router();

function normalize(s) {
  return (s || "").trim().replace(/\r\n/g, "\n").replace(/\s+/g, " ").trim();
}

// POST /api/submit
router.post("/", authenticate, async (req, res) => {
  try {
    const { code, language, problemId, roomId, contestId } = req.body;
    if (!code || !language || !problemId) {
      return res
        .status(400)
        .json({ message: "code, language, and problemId required" });
    }

    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ message: "Problem not found" });

    const allTests = [
      ...(problem.sampleTestCases || []),
      ...(problem.hiddenTestCases || []),
    ];
    const timeLimit = problem.timeLimit || 5000;

    const tests = [];
    let status = "ac";
    let error = null;
    let timedOut = false;

    for (const test of allTests) {
      const run = await runCode(code, language, test.input, timeLimit);
      const passed =
        !run.error &&
        !run.timedOut &&
        normalize(run.stdout) === normalize(test.expectedOutput);
      tests.push({
        passed,
        actualOutput: run.stdout || run.error || "",
        expectedOutput: problem.hiddenTestCases?.some(
          (h) => h.input === test.input,
        )
          ? "(hidden)"
          : test.expectedOutput,
      });
      if (!passed) status = run.timedOut ? "tle" : run.error ? "re" : "wa";
      if (run.error) error = run.error;
      if (run.timedOut) timedOut = true;
    }

    const passedCount = tests.filter((t) => t.passed).length;
    const aiFeedback = await analyzeCode(code, language);

    const submission = await Submission.create({
      userId: req.user._id,
      problemId: problem._id,
      roomId: roomId || undefined,
      contestId: contestId || undefined,
      code,
      language,
      type: "submit",
      result: {
        status: timedOut ? "tle" : status,
        passed: passedCount,
        total: allTests.length,
        output: "",
        error: error || "",
        tests,
      },
      aiFeedback,
    });

    res.json({
      submissionId: submission._id,
      result: submission.result,
      aiFeedback: submission.aiFeedback,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Submit failed" });
  }
});

export default router;
