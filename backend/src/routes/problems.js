import express from 'express';
import { Problem } from '../models/Problem.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// GET /api/problems - list (optional difficulty, tags, limit)
router.get('/', authenticate, async (req, res) => {
  try {
    const { difficulty, tags, limit = 50 } = req.query;
    const filter = {};
    if (difficulty) filter.difficulty = difficulty;
    if (tags) filter.tags = { $in: (typeof tags === 'string' ? tags.split(',') : tags) };
    const problems = await Problem.find(filter)
      .select('-hiddenTestCases')
      .limit(Number(limit))
      .lean();
    res.json(problems);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Fetch failed' });
  }
});

// GET /api/problems/random?count=3&difficulty=
router.get('/random', authenticate, async (req, res) => {
  try {
    const count = Math.min(Number(req.query.count) || 3, 10);
    const difficulty = req.query.difficulty;
    const filter = difficulty ? { difficulty } : {};
    const problems = await Problem.aggregate([
      { $match: filter },
      { $sample: { size: count } },
      { $project: { hiddenTestCases: 0 } },
    ]);
    res.json(problems);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Fetch failed' });
  }
});

// GET /api/problems/:id - single problem (no hidden tests)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const problem = await Problem.findById(req.params.id).select('-hiddenTestCases').lean();
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    res.json(problem);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Fetch failed' });
  }
});

export default router;
