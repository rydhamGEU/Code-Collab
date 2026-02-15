import express from 'express';
import { Interview } from '../models/Interview.js';
import { Room } from '../models/Room.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// POST /api/interviews - create interview (roomId, interviewerId, candidateId). candidateId optional if only host in room.
router.post('/', authenticate, async (req, res) => {
  try {
    const { roomId, interviewerId, candidateId } = req.body;
    if (!roomId || !interviewerId) {
      return res.status(400).json({ message: 'roomId and interviewerId required' });
    }
    const existing = await Interview.findOne({ roomId });
    if (existing) return res.status(400).json({ message: 'Interview already exists for this room' });
    const interview = await Interview.create({
      roomId,
      interviewerId,
      candidateId,
      problemIds: req.body.problemIds || [],
    });
    const populated = await Interview.findById(interview._id)
      .populate('interviewerId', 'username displayName')
      .populate('candidateId', 'username displayName');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Create failed' });
  }
});

// GET /api/interviews/:roomId - by room
router.get('/room/:roomId', authenticate, async (req, res) => {
  try {
    const interview = await Interview.findOne({ roomId: req.params.roomId })
      .populate('interviewerId', 'username displayName avatar')
      .populate('candidateId', 'username displayName avatar')
      .populate('problemIds');
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    res.json(interview);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Fetch failed' });
  }
});

// PATCH /api/interviews/:id - update notes, hints, evaluation
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.interviewerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only interviewer can update' });
    }
    const { notes, hintsSent, evaluation } = req.body;
    if (notes !== undefined) interview.notes = notes;
    if (Array.isArray(hintsSent)) interview.hintsSent = hintsSent;
    else if (req.body.hint) {
      interview.hintsSent.push({ problemId: req.body.problemId, hint: req.body.hint });
    }
    if (evaluation !== undefined) interview.evaluation = evaluation;
    await interview.save();
    const updated = await Interview.findById(interview._id)
      .populate('interviewerId', 'username displayName')
      .populate('candidateId', 'username displayName');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Update failed' });
  }
});

// POST /api/interviews/:id/complete - end interview, generate report
router.post('/:id/complete', authenticate, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate('interviewerId', 'username displayName')
      .populate('candidateId', 'username displayName');
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.interviewerId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only interviewer can complete' });
    }
    interview.endedAt = new Date();
    const ev = interview.evaluation || {};
    const avg = [ev.problemSolving, ev.communication, ev.codeQuality, ev.overall].filter(Boolean);
    const avgScore = avg.length ? (avg.reduce((a, b) => a + b, 0) / avg.length).toFixed(1) : 'N/A';
    interview.report = `Interview Report\nCandidate: ${interview.candidateId.displayName || interview.candidateId.username}\nCompleted: ${interview.endedAt.toISOString()}\nDuration: ${Math.round((interview.endedAt - interview.startedAt) / 60000)} min\nScores - Problem Solving: ${ev.problemSolving || '-'}, Communication: ${ev.communication || '-'}, Code Quality: ${ev.codeQuality || '-'}, Overall: ${ev.overall || '-'}\nAverage: ${avgScore}\nNotes: ${interview.notes || 'None'}\nComment: ${ev.comment || 'None'}`;
    await interview.save();
    const room = await Room.findById(interview.roomId);
    if (room) {
      room.status = 'completed';
      await room.save();
    }
    res.json(interview);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Complete failed' });
  }
});

export default router;
