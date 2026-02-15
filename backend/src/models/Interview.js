import mongoose from 'mongoose';

const hintSchema = new mongoose.Schema({
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  hint: { type: String, required: true },
  sentAt: { type: Date, default: Date.now },
}, { _id: false });

const evaluationSchema = new mongoose.Schema({
  problemSolving: { type: Number, min: 1, max: 5 },
  communication: { type: Number, min: 1, max: 5 },
  codeQuality: { type: Number, min: 1, max: 5 },
  overall: { type: Number, min: 1, max: 5 },
  comment: { type: String, default: '' },
}, { _id: false });

const interviewSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    interviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    notes: { type: String, default: '' },
    hintsSent: [hintSchema],
    evaluation: evaluationSchema,
    report: { type: String, default: '' },
  },
  { timestamps: true }
);

interviewSchema.index({ roomId: 1 });
interviewSchema.index({ interviewerId: 1 });
interviewSchema.index({ candidateId: 1 });

export const Interview = mongoose.model('Interview', interviewSchema);
