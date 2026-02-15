import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { config } from './config/index.js';
import app from './app.js';
import { attachSocketHandlers } from './socket/index.js';
import { seedIfEmpty } from './scripts/seedProblems.js';
import { logEmailStatus } from './services/emailService.js';

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: config.clientUrl, credentials: true },
  pingTimeout: 60000,
  pingInterval: 25000,
});

attachSocketHandlers(io);
app.set('io', io);

async function start() {
  const uri = config.mongoUri;
  if (!uri) {
    console.error('MONGODB_URI is required. Set it in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB connected:', uri.replace(/:[^:@]+@/, ':****@'));
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }

  const seeded = await seedIfEmpty();
  if (seeded) console.log('Database ready with problems.');

  logEmailStatus();

  server.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
    console.log(`Frontend: ${config.clientUrl}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
