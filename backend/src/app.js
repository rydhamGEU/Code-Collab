import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';
import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import problemRoutes from './routes/problems.js';
import runRoutes from './routes/run.js';
import submitRoutes from './routes/submit.js';
import contestRoutes from './routes/contests.js';
import interviewRoutes from './routes/interviews.js';
import analyticsRoutes from './routes/analytics.js';

const app = express();

app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/run', runRoutes);
app.use('/api/submit', submitRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

export default app;
