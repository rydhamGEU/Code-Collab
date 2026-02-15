import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import CodeEditor from '../components/CodeEditor';
import { api } from '../services/api';

export default function InterviewRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [room, setRoom] = useState(null);
  const [interview, setInterview] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [problem, setProblem] = useState(null);
  const [notes, setNotes] = useState('');
  const [hints, setHints] = useState([]);
  const [receivedHints, setReceivedHints] = useState([]);
  const [evaluation, setEvaluation] = useState({ problemSolving: 3, communication: 3, codeQuality: 3, overall: 3, comment: '' });
  const [hintInput, setHintInput] = useState('');
  const [runResult, setRunResult] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const partnerRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const isInterviewer = interview?.interviewerId?._id?.toString() === user?._id?.toString() || interview?.interviewerId?.toString() === user?._id?.toString();

  useEffect(() => {
    if (!roomCode) return;
    let roomData;
    api.get(`/rooms/${roomCode}`)
      .then((r) => {
        roomData = r?.data;
        if (!roomData) {
          setLoadError('Room not found or no data returned');
          return null;
        }
        setRoom(roomData);
        return roomData._id;
      })
      .then(async (roomId) => {
        if (!roomId) return null;
        let data;
        try {
          const res = await api.get(`/interviews/room/${roomId}`);
          data = res?.data;
        } catch {
          data = null;
        }
        if (!data && roomData) {
          try {
            const hostId = roomData.hostId?._id || roomData.hostId;
            const candidateId = user?._id && hostId?.toString() !== user._id ? user._id : null;
            let problemIds = [];
            try {
              const rand = await api.get('/problems/random?count=1');
              const list = rand?.data;
              if (Array.isArray(list) && list[0]?._id) problemIds = [list[0]._id];
            } catch { /* ignore */ }
            const createRes = await api.post('/interviews', { roomId: roomData._id, interviewerId: hostId, candidateId, problemIds });
            data = createRes?.data;
          } catch {
            data = null;
          }
        }
        if (!data) {
          setLoadError('Could not load or create interview');
          return;
        }
        setInterview(data);
        setNotes(data.notes || '');
        setHints(data.hintsSent || []);
        setEvaluation(data.evaluation || { problemSolving: 3, communication: 3, codeQuality: 3, overall: 3, comment: '' });
        const firstProblem = data.problemIds?.[0];
        if (firstProblem && typeof firstProblem === 'object' && firstProblem.title) {
          setProblem(firstProblem);
        } else {
          const pid = firstProblem?._id || firstProblem;
          if (pid) api.get(`/problems/${pid}`).then((p) => setProblem(p?.data)).catch(() => {});
        }
      })
      .catch((err) => {
        setLoadError(err?.message || 'Failed to load room or interview');
      });
  }, [roomCode, navigate, user?._id]);

  useEffect(() => {
    if (!socket || !roomCode) return;
    socket.emit('join_room', { roomCode, mode: 'interview', role: isInterviewer ? 'interviewer' : 'candidate' });
    socket.on('room_joined', (data) => {
      const other = data.participants?.find((p) => p.userId?._id?.toString() !== user?._id?.toString());
      partnerRef.current = other?.userId;
    });
    socket.on('code_full', (data) => {
      if (data.userId !== user?._id?.toString() && data.code !== undefined) setCode(data.code);
    });
    socket.on('code_update', (data) => {
      if (data.userId !== user?._id?.toString() && typeof data.delta === 'string') setCode(data.delta);
    });
    socket.on('hint_receive', (data) => setReceivedHints((h) => [...h, data.hint]));
    socket.on('hint_request', () => {});
    return () => {
      if (socket && roomCode) socket.emit('leave_room', { roomCode });
      socket.off('room_joined');
      socket.off('code_full');
      socket.off('code_update');
      socket.off('hint_receive');
      socket.off('hint_request');
    };
  }, [socket, roomCode, user?._id, isInterviewer]);

  const emitCodeUpdate = useCallback((newCode) => {
    if (socket && roomCode) socket.emit('code_full', { roomCode, code: newCode, language });
  }, [socket, roomCode, language]);

  const handleCodeChange = useCallback((newCode) => {
    setCode(newCode);
    emitCodeUpdate(newCode);
  }, [emitCodeUpdate]);

  const requestHint = () => {
    if (socket && roomCode && problem?._id) socket.emit('hint_request', { roomCode, problemId: problem._id });
  };

  const sendHint = (hintText) => {
    const text = (hintText ?? hintInput).trim();
    if (!text || !socket || !roomCode) return;
    socket.emit('hint_send', { roomCode, problemId: problem?._id, hint: text });
    setHints((h) => [...h, { hint: text }]);
    setHintInput('');
  };

  const saveEvaluation = async () => {
    if (!interview?._id) return;
    await api.patch(`/interviews/${interview._id}`, { evaluation });
  };

  const completeInterview = async () => {
    if (!interview?._id) return;
    await api.post(`/interviews/${interview._id}/complete`);
    navigate('/dashboard');
  };

  const handleRun = async () => {
    setRunResult(null);
    try {
      const res = await api.post('/run', { code, language, problemId: problem?._id });
      setRunResult(res.data);
    } catch (err) {
      setRunResult({ error: err.message });
    }
  };

  const webrtc = useWebRTC(socket, roomCode, partnerRef.current?._id?.toString?.() || partnerRef.current);

  useEffect(() => {
    if (remoteAudioRef.current && webrtc.remoteStream) {
      remoteAudioRef.current.srcObject = webrtc.remoteStream;
    }
  }, [webrtc.remoteStream]);

  if (loadError) {
    return (
      <div className="p-6 min-h-[60vh] flex flex-col">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Interview — {roomCode}</h2>
        <div className="flex-1 flex flex-col items-center justify-center gap-6 rounded-xl bg-gray-800/50 border border-gray-700 p-8">
          <p className="text-red-400 text-center text-lg">{loadError}</p>
          <button onClick={() => navigate('/dashboard')} className="rounded-xl bg-brand-600 hover:bg-brand-500 px-6 py-3 text-white font-medium shadow-lg">Back to Dashboard</button>
        </div>
      </div>
    );
  }
  if (!room || !interview) {
    return (
      <div className="p-6 min-h-[60vh] flex flex-col">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Interview — {roomCode}</h2>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-xl bg-gray-800/50 border border-gray-700 p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-brand-500 border-t-transparent" />
          <p className="text-gray-400">Loading interview…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col min-h-[calc(100vh-10rem)] gap-2">
      <div className="flex items-center justify-between">
        <span className="text-gray-400">Interview · Room {roomCode} · {isInterviewer ? 'Interviewer' : 'Candidate'}</span>
        <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
        <div className="flex gap-2">
          <button onClick={webrtc.isConnected ? webrtc.stopAudio : webrtc.startAudio} className="rounded-lg bg-gray-600 px-3 py-1.5 text-sm">{webrtc.isConnected ? 'Leave audio' : 'Join audio'}</button>
          {webrtc.isConnected && <button onClick={webrtc.toggleMute} className="rounded-lg bg-gray-600 px-3 py-1.5 text-sm">{webrtc.isMuted ? 'Unmute' : 'Mute'}</button>}
        </div>
      </div>

      {webrtc.remoteStream && <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />}

      <div className="flex-1 flex gap-4 min-h-0">
        <div className="w-96 rounded-xl bg-gray-900 border border-gray-700 p-4 overflow-auto space-y-4 shadow-inner">
          {problem ? (
            <div>
              <h3 className="font-medium text-brand-400">{problem.title}</h3>
              <p className="text-gray-300 text-sm whitespace-pre-wrap">{problem.description}</p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No problem assigned yet. The interviewer can add one from the room.</p>
          )}
          {isInterviewer && (
            <>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Private notes</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => api.patch(`/interviews/${interview._id}`, { notes })} className="w-full h-24 rounded bg-gray-800 border border-gray-700 p-2 text-sm text-white" placeholder="Notes..." />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Send hint</label>
                <input type="text" value={hintInput} onChange={(e) => setHintInput(e.target.value)} placeholder="Hint..." className="w-full rounded bg-gray-800 border border-gray-700 px-2 py-1.5 text-sm text-white mb-1" onKeyDown={(e) => e.key === 'Enter' && sendHint()} />
                <button onClick={() => sendHint()} className="rounded bg-brand-600 px-3 py-1 text-sm">Send hint</button>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2">Evaluation (1-5)</h4>
                {['problemSolving', 'communication', 'codeQuality', 'overall'].map((k) => (
                  <div key={k} className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">{k}</span>
                    <input type="number" min={1} max={5} value={evaluation[k]} onChange={(e) => setEvaluation((ev) => ({ ...ev, [k]: +e.target.value }))} className="w-12 rounded bg-gray-800 text-center text-white" />
                  </div>
                ))}
                <textarea value={evaluation.comment} onChange={(e) => setEvaluation((ev) => ({ ...ev, comment: e.target.value }))} className="w-full mt-2 rounded bg-gray-800 border border-gray-700 p-2 text-sm text-white" placeholder="Comment" />
                <button onClick={saveEvaluation} className="mt-2 rounded bg-gray-600 px-3 py-1 text-sm">Save evaluation</button>
                <button onClick={completeInterview} className="mt-2 ml-2 rounded bg-green-700 px-3 py-1 text-sm">End interview</button>
              </div>
            </>
          )}
          {!isInterviewer && (
            <div>
              <button onClick={requestHint} className="rounded bg-brand-600 px-3 py-1 text-sm">Request hint</button>
              <div className="mt-2 text-sm text-gray-400">Received hints:</div>
              {receivedHints.map((h, i) => <p key={i} className="text-gray-300 text-sm">{h}</p>)}
            </div>
          )}
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded bg-gray-800 border border-gray-700 px-2 py-1 text-sm text-white">
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
            {!isInterviewer && <button onClick={handleRun} className="rounded bg-gray-600 px-3 py-1 text-sm">Run</button>}
          </div>
          <CodeEditor value={code} onChange={handleCodeChange} language={language} readOnly={isInterviewer} height="100%" />
          {runResult && (
            <div className="mt-2 rounded bg-gray-900 border border-gray-800 p-2 text-sm">
              {runResult.status} - {runResult.passed}/{runResult.total}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
