import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import CodeEditor from '../components/CodeEditor';
import { api } from '../services/api';
import { getBoilerplate, SUPPORTED_LANGUAGES } from '../utils/boilerplate';

const CONTEST_DURATION_MS = 25 * 60 * 1000;

export default function ContestRoom() {
  const { contestId } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [contest, setContest] = useState(null);
  const [contestError, setContestError] = useState(null);
  const [tab, setTab] = useState(0);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(['', '', '']);
  const [runResult, setRunResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [solved, setSolved] = useState({});
  const [remainingMs, setRemainingMs] = useState(CONTEST_DURATION_MS);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!contestId) {
      navigate('/dashboard');
      return;
    }
    setContestError(null);
    api.get(`/contests/${contestId}`)
      .then((r) => {
        const data = r?.data;
        if (!data) {
          setContestError('Contest not found or no data returned');
          return;
        }
        setContest(data);
        // Use problem-specific boilerplate if available
        const codes = (data.problemIds || []).map((p, idx) => {
          const prob = p._id ? p : (data.problems?.find?.(x => x._id === p) || {});
          if (prob.boilerplate && prob.boilerplate['javascript']) return prob.boilerplate['javascript'];
          return getBoilerplate('javascript');
        });
        setCode(codes);
        const end = new Date(data.endTime).getTime();
        const tick = () => {
          const now = Date.now();
          if (now >= end) {
            setRemainingMs(0);
            if (timerRef.current) clearInterval(timerRef.current);
            return;
          }
          setRemainingMs(end - now);
        };
        tick();
        timerRef.current = setInterval(tick, 1000);
      })
      .catch((err) => {
        setContestError(err?.message || 'Failed to load contest');
      });
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [contestId, navigate]);

  useEffect(() => {
    if (!contestId) return;
    api.get(`/contests/${contestId}/leaderboard`).then((r) => setLeaderboard(r?.data?.leaderboard || [])).catch(() => {});
  }, [contestId, runResult]);

  useEffect(() => {
    if (!socket || !contest) return;
    const roomCode = contest.roomId?.roomCode || contest.roomCode;
    if (!roomCode) return;
    socket.emit('join_room', { roomCode, mode: 'contest' });
    socket.on('leaderboard_update', (data) => {
      if (data?.rankings) setLeaderboard(data.rankings);
    });
    socket.on('problem_solved', (data) => setSolved((s) => ({ ...s, [data?.problemIndex]: true })));
    return () => {
      if (socket) {
        socket.off('leaderboard_update');
        socket.off('problem_solved');
      }
    };
  }, [socket, contest]);

  const problem = contest?.problemIds?.[tab] || contest?.problemIds?.[tab];
  const problemId = problem?._id || problem;

  const handleRun = async () => {
    if (!problemId) return;
    setRunResult(null);
    try {
      const res = await api.post('/run', { code: code[tab], language, problemId });
      setRunResult(res.data);
    } catch (err) {
      setRunResult({ error: err.message });
    }
  };

  const handleSubmit = async () => {
    if (!problemId || !contestId) return;
    setRunResult(null);
    try {
      const res = await api.post(`/contests/${contestId}/submit`, {
        code: code[tab],
        language,
        problemIndex: tab,
      });
      setRunResult(res.data);
      if (res.data.solved) setSolved((s) => ({ ...s, [tab]: true }));
      const lb = await api.get(`/contests/${contestId}/leaderboard`);
      setLeaderboard(lb.data.leaderboard || []);
    } catch (err) {
      setRunResult({ error: err.message });
    }
  };

  const formatTime = (ms) => {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (contestError) {
    return (
      <div className="p-6 min-h-[60vh] flex flex-col">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Contest</h2>
        <div className="flex-1 flex flex-col items-center justify-center gap-6 rounded-xl bg-gray-800/50 border border-gray-700 p-8">
          <p className="text-red-400 text-center text-lg">{contestError}</p>
          <button onClick={() => navigate('/dashboard')} className="rounded-xl bg-brand-600 hover:bg-brand-500 px-6 py-3 text-white font-medium shadow-lg">Back to Dashboard</button>
        </div>
      </div>
    );
  }
  if (!contest) {
    return (
      <div className="p-6 min-h-[60vh] flex flex-col">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Contest</h2>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-xl bg-gray-800/50 border border-gray-700 p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-brand-500 border-t-transparent" />
          <p className="text-gray-400">Loading contest…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col min-h-[calc(100vh-10rem)] gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-xl font-mono font-bold text-red-400">{formatTime(remainingMs)}</span>
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              onClick={() => setTab(i)}
              className={`rounded-lg px-4 py-2 text-sm ${tab === i ? 'bg-brand-600' : 'bg-gray-800'} ${solved[i] ? 'ring-2 ring-green-500' : ''}`}
            >
              Problem {i + 1} {solved[i] && '✓'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <label className="text-gray-400 text-sm">Language</label>
          <select
            value={language}
            onChange={(e) => {
              const newLang = e.target.value;
              setLanguage(newLang);
              setCode((c) => {
                const n = [...c];
                // Use problem-specific boilerplate if available
                const prob = problem?._id ? problem : (contest?.problems?.find?.(x => x._id === problemId) || {});
                if (prob.boilerplate && prob.boilerplate[newLang]) n[tab] = prob.boilerplate[newLang];
                else n[tab] = getBoilerplate(newLang);
                return n;
              });
            }}
            className="rounded-lg bg-gray-800 border border-gray-600 text-gray-200 px-3 py-1.5 text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            {SUPPORTED_LANGUAGES.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button onClick={handleRun} className="rounded-lg bg-gray-600 hover:bg-gray-500 px-4 py-1.5 text-sm">Run</button>
          <button onClick={handleSubmit} disabled={solved[tab]} className="rounded-lg bg-brand-600 hover:bg-brand-500 px-4 py-1.5 text-sm disabled:opacity-50">Submit</button>
        </div>
      </div>

      <div className="flex-1 flex gap-4 min-h-[400px]">
        <div className="w-96 rounded-xl bg-gray-900 border border-gray-700 p-4 overflow-auto shadow-inner">
          {problem ? (
            <>
              <h3 className="font-medium text-brand-400">{problem.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded ${problem.difficulty === 'easy' ? 'bg-green-900' : problem.difficulty === 'medium' ? 'bg-yellow-900' : 'bg-red-900'}`}>{problem.difficulty}</span>
              <p className="text-gray-300 text-sm mt-2 whitespace-pre-wrap">{problem.description}</p>
            </>
          ) : (
            <p className="text-gray-500 text-sm">No problem for this slot. Select another tab.</p>
          )}
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <CodeEditor
            value={code[tab]}
            onChange={(v) => setCode((c) => {
              const n = [...c];
              n[tab] = v;
              return n;
            })}
            language={language}
            height="100%"
          />
          {runResult && (
            <div className="mt-2 rounded-lg bg-gray-900 border border-gray-800 p-4 text-sm">
              {runResult.error && <p className="text-red-400">{runResult.error}</p>}
              {runResult.status && <p className={runResult.status === 'ac' ? 'text-green-400' : 'text-red-400'}>{runResult.status.toUpperCase()} - {runResult.passed}/{runResult.total}</p>}
            </div>
          )}
        </div>
        <div className="w-64 rounded-lg bg-gray-900 border border-gray-800 p-4 overflow-auto">
          <h4 className="font-medium text-gray-300 mb-2">Leaderboard</h4>
          {leaderboard.map((p, i) => (
            <div key={i} className="flex justify-between text-sm py-1">
              <span className="text-gray-400">{i + 1}. {p.userId?.username ?? p.userId}</span>
              <span className="text-brand-400">{p.totalScore}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
