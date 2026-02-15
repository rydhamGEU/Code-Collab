import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function Dashboard() {
  const [mode, setMode] = useState('collab');
  const [roomCode, setRoomCode] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);
  const [error, setError] = useState('');
  const [role, setRole] = useState('interviewer');
  const navigate = useNavigate();

  const handleCreateRoom = async () => {
    setError('');
    setCreateLoading(true);
    try {
      const res = await api.post('/rooms', { mode, role: mode === 'interview' ? role : undefined });
      const data = res?.data;
      if (!data) {
        setError('Invalid response from server');
        return;
      }
      if (mode === 'contest') {
        const problemsRes = await api.get('/problems/random?count=3');
        const problemIds = (problemsRes?.data || []).map((p) => p._id).filter(Boolean);
        if (problemIds.length < 3) {
          setError('Not enough problems in database. Restart the backend so it can seed problems, or run "npm run seed" in the backend folder.');
          return;
        }
        const contestRes = await api.post('/contests', { roomId: data._id, problemIds });
        const cid = contestRes?.data?._id;
        if (cid) navigate(`/dashboard/contest/${cid}`);
        else setError('Contest created but could not navigate.');
      } else {
        const code = data.roomCode || data.room_code;
        if (code) {
          if (mode === 'interview') navigate(`/dashboard/interview/${code}`);
          else navigate(`/dashboard/room/${code}`);
        } else setError('Room created but no room code returned.');
      }
    } catch (err) {
      setError(err?.message || 'Failed to create room');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!roomCode.trim()) return;
    setError('');
    setJoinLoading(true);
    try {
      const res = await api.post('/rooms/join', { roomCode: roomCode.trim().toUpperCase() });
      const code = roomCode.trim().toUpperCase();
      const mode = res?.data?.mode;
      if (mode === 'interview') navigate(`/dashboard/interview/${code}`);
      else navigate(`/dashboard/room/${code}`);
    } catch (err) {
      setError(err?.message || 'Failed to join room');
    } finally {
      setJoinLoading(false);
    }
  };

  const modes = [
    { id: 'collab', label: 'Collab', desc: 'Pair programming & shared editor', icon: '👥' },
    { id: 'contest', label: 'Contest', desc: '3 problems, 25 min, leaderboard', icon: '🏆' },
    { id: 'interview', label: 'Interview', desc: 'Mock interview with hints', icon: '🎤' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-100 to-gray-300 bg-clip-text text-transparent">Dashboard</h1>
        <p className="text-gray-500 mt-1">Create a room or join with a code</p>
      </div>
      {error && (
        <div className="rounded-xl bg-red-900/20 border border-red-800/50 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-gray-900/60 border border-gray-800/80 p-6 space-y-6 shadow-xl shadow-black/30 backdrop-blur-sm">
        <h2 className="font-semibold text-gray-200 text-lg flex items-center gap-2">
          <span className="text-2xl">✨</span> Create room
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {modes.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-xl p-4 text-left transition-all border-2 ${mode === m.id ? 'border-brand-500 bg-brand-600/20 text-white shadow-lg shadow-brand-600/20' : 'border-gray-700 bg-gray-800/50 text-gray-400 hover:border-gray-600 hover:text-gray-200'}`}
            >
              <span className="text-2xl block mb-2">{m.icon}</span>
              <span className="font-medium block">{m.label}</span>
              <span className="text-xs opacity-80">{m.desc}</span>
            </button>
          ))}
        </div>
        {mode === 'interview' && (
          <div className="flex gap-6 pt-2">
            <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
              <input type="radio" name="role" checked={role === 'interviewer'} onChange={() => setRole('interviewer')} className="accent-brand-500" />
              Interviewer
            </label>
            <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
              <input type="radio" name="role" checked={role === 'candidate'} onChange={() => setRole('candidate')} className="accent-brand-500" />
              Candidate
            </label>
          </div>
        )}
        <button
          onClick={handleCreateRoom}
          disabled={createLoading}
          className="rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-medium px-6 py-3 shadow-lg shadow-brand-600/25 disabled:opacity-50 transition-all"
        >
          {createLoading ? 'Creating…' : 'Create room'}
        </button>
      </div>

      <div className="rounded-2xl bg-gray-900/60 border border-gray-800/80 p-6 space-y-4 shadow-xl shadow-black/30 backdrop-blur-sm">
        <h2 className="font-semibold text-gray-200 text-lg flex items-center gap-2">
          <span className="text-2xl">🔗</span> Join with code
        </h2>
        <div className="flex gap-3">
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="e.g. ABC123"
            className="flex-1 rounded-xl bg-gray-800 border border-gray-700 px-4 py-3 text-white placeholder-gray-500 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none transition"
            maxLength={6}
          />
          <button
            onClick={handleJoinRoom}
            disabled={joinLoading || !roomCode.trim()}
            className="rounded-xl bg-gray-700 hover:bg-gray-600 text-white font-medium px-6 py-3 disabled:opacity-50 transition shrink-0"
          >
            {joinLoading ? 'Joining…' : 'Join'}
          </button>
        </div>
      </div>
    </div>
  );
}
