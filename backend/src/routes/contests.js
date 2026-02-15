import express from 'express';
import { Contest } from '../models/Contest.js';
import { Room } from '../models/Room.js';
import { Problem } from '../models/Problem.js';
import { Submission } from '../models/Submission.js';
import { authenticate } from '../middleware/auth.js';
import { runCode } from '../services/codeRunner.js';

const router = express.Router();
const CONTEST_DURATION_MS = 25 * 60 * 1000;

function normalize(s) {
  return (s || '').trim().replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

// POST /api/contests - create contest (roomId, problemIds [3])
router.post('/', authenticate, async (req, res) => {
  try {
    const { roomId, problemIds } = req.body;
    if (!roomId || !Array.isArray(problemIds) || problemIds.length !== 3) {
      return res.status(400).json({ message: 'roomId and problemIds (array of 3) required' });
    }
    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (room.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only host can start contest' });
    }
    const startTime = new Date();
    const endTime = new Date(startTime.getTime() + CONTEST_DURATION_MS);
    const contest = await Contest.create({
      roomId,
      problemIds,
      startTime,
      endTime,
      participants: room.participants.map(p => ({
        userId: p.userId,
        scores: problemIds.map((_, i) => ({ problemIndex: i, score: 0, attempts: 0 })),
        totalScore: 0,
      })),
      status: 'active',
    });
    await Room.findByIdAndUpdate(roomId, { contestId: contest._id, status: 'active' });
    const populated = await Contest.findById(contest._id)
      .populate('problemIds')
      .populate('participants.userId', 'username displayName avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Create contest failed' });
  }
});

// GET /api/contests/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id)
      .populate('problemIds')
      .populate('roomId', 'roomCode')
      .populate('participants.userId', 'username displayName avatar');
    if (!contest) return res.status(404).json({ message: 'Contest not found' });
    const problems = contest.problemIds.map(p => ({
      _id: p._id,
      title: p.title,
      description: p.description,
      difficulty: p.difficulty,
      tags: p.tags,
      examples: p.examples,
      sampleTestCases: p.sampleTestCases,
    }));
    res.json({ ...contest.toObject(), problemIds: problems });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Fetch failed' });
  }
});

// GET /api/contests/:id/leaderboard
router.get('/:id/leaderboard', authenticate, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id)
      .populate('participants.userId', 'username displayName avatar')
      .lean();
    if (!contest) return res.status(404).json({ message: 'Contest not found' });
    const rankings = contest.participants
      .map(p => ({
        userId: p.userId,
        totalScore: p.totalScore,
        scores: p.scores,
        lastUpdated: p.lastUpdated,
      }))
      .sort((a, b) => b.totalScore - a.totalScore);
    res.json({ leaderboard: rankings });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Fetch failed' });
  }
});

// POST /api/contests/:id/submit - submit for contest
router.post('/:id/submit', authenticate, async (req, res) => {
  try {
    const { code, language, problemIndex } = req.body;
    if (code === undefined || !language || problemIndex === undefined) {
      return res.status(400).json({ message: 'code, language, problemIndex required' });
    }
    const contest = await Contest.findById(req.params.id);
    if (!contest) return res.status(404).json({ message: 'Contest not found' });
    if (new Date() > contest.endTime) {
      return res.status(400).json({ message: 'Contest has ended' });
    }
    const problemId = contest.problemIds[problemIndex];
    if (!problemId) return res.status(400).json({ message: 'Invalid problem index' });
    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    const allTests = [...(problem.sampleTestCases || []), ...(problem.hiddenTestCases || [])];
    const timeLimit = problem.timeLimit || 5000;
    let passed = 0;
    let status = 'ac';
    for (const test of allTests) {
      const run = runCode(code, language, test.input, timeLimit);
      const ok = !run.error && !run.timedOut && normalize(run.stdout) === normalize(test.expectedOutput);
      if (ok) passed++; else status = run.timedOut ? 'tle' : 're';
    }
    const allPassed = passed === allTests.length;

    let participant = contest.participants.find(
      p => p.userId.toString() === req.user._id.toString()
    );
    if (!participant) {
      contest.participants.push({
        userId: req.user._id,
        scores: contest.problemIds.map((_, i) => ({ problemIndex: i, score: 0, attempts: 0 })),
        totalScore: 0,
        lastUpdated: new Date(),
      });
      participant = contest.participants[contest.participants.length - 1];
    }
    const scoreEntry = participant.scores[problemIndex] || { problemIndex, score: 0, attempts: 0 };
    scoreEntry.attempts = (scoreEntry.attempts || 0) + 1;
    if (allPassed && !scoreEntry.solvedAt) {
      const timeBonus = Math.max(0, Math.floor((contest.endTime - new Date()) / 1000));
      scoreEntry.score = 100 + Math.min(50, Math.floor(timeBonus / 60));
      scoreEntry.solvedAt = new Date();
    }
    participant.scores[problemIndex] = scoreEntry;
    participant.totalScore = participant.scores.reduce((s, e) => s + (e.score || 0), 0);
    participant.lastUpdated = new Date();
    await contest.save();

    const io = req.app.get('io');
    if (io) {
      const room = await Room.findById(contest.roomId);
      if (room) {
        const roomName = `room:${room.roomCode}`;
        const updated = await Contest.findById(contest._id)
          .populate('participants.userId', 'username displayName avatar');
        io.to(roomName).emit('leaderboard_update', {
          participants: updated.participants,
          rankings: updated.participants
            .map(p => ({ userId: p.userId, totalScore: p.totalScore, scores: p.scores }))
            .sort((a, b) => b.totalScore - a.totalScore),
        });
        if (allPassed) {
          io.to(roomName).emit('problem_solved', { userId: req.user._id.toString(), problemIndex });
        }
      }
    }

    res.json({
      status: allPassed ? 'ac' : status,
      passed,
      total: allTests.length,
      score: scoreEntry.score,
      totalScore: participant.totalScore,
      solved: !!scoreEntry.solvedAt,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Submit failed' });
  }
});

export default router;
