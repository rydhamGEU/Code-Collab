import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import CodeEditor from '../components/CodeEditor';
import { api } from '../services/api';
import { getBoilerplate } from '../utils/boilerplate';

export default function CollabRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [room, setRoom] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [problem, setProblem] = useState(null);
  const [runResult, setRunResult] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [blurPartner, setBlurPartner] = useState(false);
  const [partner, setPartner] = useState(null);
  const [problemList, setProblemList] = useState([]);
  const codeSyncRef = useRef(false);
  const remoteAudioRef = useRef(null);
  const remoteUserId = partner?.userId?._id?.toString?.() || partner?.userId;
  const webrtc = useWebRTC(socket, roomCode, remoteUserId);

  useEffect(() => {
    if (remoteAudioRef.current && webrtc.remoteStream) {
      remoteAudioRef.current.srcObject = webrtc.remoteStream;
    }
  }, [webrtc.remoteStream]);

  const [roomError, setRoomError] = useState(null);

  useEffect(() => {
    if (!roomCode) {
      navigate('/dashboard');
      return;
    }
    setRoomError(null);
    api.get(`/rooms/${roomCode}`)
      .then((r) => {
        const data = r?.data;
        if (data) {
          setRoom(data);
          if (data.problemId) {
            const pid = data.problemId._id || data.problemId;
            api.get(`/problems/${pid}`).then((p) => {
              setProblem(p?.data);
              // Set code to problem-specific boilerplate for current language
              if (p?.data?.boilerplate && p.data.boilerplate[language]) setCode(p.data.boilerplate[language]);
              else setCode(getBoilerplate(language));
            }).catch(() => {});
          }
        } else {
          setRoomError('Room not found or no data returned');
        }
      })
      .catch((err) => {
        setRoomError(err?.message || 'Failed to load room');
      });
    api.get('/problems?limit=50').then((r) => setProblemList(r?.data || [])).catch(() => setProblemList([]));
  }, [roomCode, navigate]);

  const refreshProblems = () => {
    api.get('/problems?limit=50').then((r) => setProblemList(r?.data || [])).catch(() => setProblemList([]));
  };

  useEffect(() => {
    if (!socket || !roomCode) return;
    socket.emit('join_room', { roomCode, mode: 'collab' });
    const onRoomJoined = (data) => {
      setRoom((prev) => data.room || prev);
      setCode(data.code ?? '');
      setLanguage(data.language ?? 'javascript');
      if (data.participants && user) {
        const myId = user._id?.toString?.() || user.id;
        const other = data.participants.find((p) => {
          const pid = p.userId?._id?.toString?.() || p.userId?.toString?.();
          return pid && pid !== myId;
        });
        setPartner(other?.userId ? { userId: other.userId } : null);
      }
      codeSyncRef.current = true;
    };
    socket.on('room_joined', onRoomJoined);
    socket.on('user_joined', (data) => setPartner(data.participant?.userId ? { userId: data.participant.userId } : null));
    socket.on('user_left', () => setPartner(null));
    socket.on('code_update', (data) => {
      if (user && data.userId === (user._id?.toString?.() || user.id)) return;
      if (typeof data.delta === 'string') setCode(data.delta);
      else if (data.delta?.text) setCode((c) => c + data.delta.text);
    });
    socket.on('code_full', (data) => {
      if (user && data.userId === (user._id?.toString?.() || user.id)) return;
      if (data.code !== undefined) setCode(data.code);
      if (data.language !== undefined) setLanguage(data.language);
    });
    socket.on('language_change', (data) => setLanguage(data.language || 'javascript'));
    socket.on('chat_message', (msg) => setChatMessages((m) => [...m, msg]));
    socket.on('webrtc_offer', (data) => webrtc.handleRemoteOffer(data?.offer));
    socket.on('webrtc_answer', (data) => webrtc.handleRemoteAnswer(data?.answer));
    socket.on('webrtc_ice', (data) => webrtc.handleRemoteIce(data?.candidate));
    return () => {
      if (socket && roomCode) socket.emit('leave_room', { roomCode });
      socket.off('room_joined', onRoomJoined);
      socket.off('user_joined');
      socket.off('user_left');
      socket.off('code_update');
      socket.off('code_full');
      socket.off('language_change');
      socket.off('chat_message');
      socket.off('webrtc_offer');
      socket.off('webrtc_answer');
      socket.off('webrtc_ice');
    };
  }, [socket, roomCode]);

  const emitCodeUpdate = useCallback(
    (newCode) => {
      if (socket && roomCode && codeSyncRef.current) {
        socket.emit('code_update', { roomCode, delta: newCode });
      }
    },
    [socket, roomCode]
  );

  const handleCodeChange = useCallback(
    (newCode) => {
      setCode(newCode);
      emitCodeUpdate(newCode);
    },
    [emitCodeUpdate]
  );

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    setLanguage(lang);
    // Set code to problem-specific boilerplate for new language
    if (problem && problem.boilerplate && problem.boilerplate[lang]) setCode(problem.boilerplate[lang]);
    else setCode(getBoilerplate(lang));
    if (socket && roomCode) socket.emit('language_change', { roomCode, language: lang });
  };

  const handleRun = async () => {
    setRunResult(null);
    try {
      const res = await api.post('/run', {
        code,
        language,
        problemId: problem?._id,
        includeFeedback: true,
      });
      setRunResult(res.data);
    } catch (err) {
      setRunResult({ error: err.message, status: 're' });
    }
  };

  const handleSubmit = async () => {
    if (!problem?._id) return;
    setRunResult(null);
    try {
      const res = await api.post('/submit', {
        code,
        language,
        problemId: problem._id,
        roomId: room?._id,
      });
      setRunResult({ ...res.data.result, aiFeedback: res.data.aiFeedback });
    } catch (err) {
      setRunResult({ error: err.message, status: 're' });
    }
  };

  const sendChat = () => {
    if (!chatInput.trim() || !socket || !roomCode) return;
    socket.emit('chat_message', { roomCode, text: chatInput.trim() });
    setChatInput('');
  };

  if (roomError) {
    return (
      <div className="p-6 min-h-[60vh] flex flex-col">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Collab Room — {roomCode}</h2>
        <div className="flex-1 flex flex-col items-center justify-center gap-6 rounded-xl bg-gray-800/50 border border-gray-700 p-8">
          <p className="text-red-400 text-center text-lg">{roomError}</p>
          <button onClick={() => navigate('/dashboard')} className="rounded-xl bg-brand-600 hover:bg-brand-500 px-6 py-3 text-white font-medium shadow-lg">Back to Dashboard</button>
        </div>
      </div>
    );
  }
  if (!room) {
    return (
      <div className="p-6 min-h-[60vh] flex flex-col">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Collab Room — {roomCode}</h2>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-xl bg-gray-800/50 border border-gray-700 p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-brand-500 border-t-transparent" />
          <p className="text-gray-400">Loading room…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col min-h-[calc(100vh-10rem)] gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-gray-400">Room: <strong className="text-white">{roomCode}</strong></span>
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} title={connected ? 'Connected' : 'Disconnected'} />
          {partner && <span className="text-sm text-gray-400">Partner: {partner.userId?.username ?? partner.userId}</span>}
          <select
            value={problem?._id || ''}
            onChange={(e) => {
              const id = e.target.value;
              if (!id || !room?._id) return;
              api.patch(`/rooms/${room._id}`, { problemId: id }).then(() => {
                api.get(`/problems/${id}`).then((p) => {
                  setProblem(p?.data);
                  if (p?.data?.boilerplate && p.data.boilerplate[language]) setCode(p.data.boilerplate[language]);
                  else setCode(getBoilerplate(language));
                });
              });
            }}
            className="rounded-lg bg-gray-800 border border-gray-600 px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-brand-500"
          >
            <option value="">Select a problem</option>
            {problemList.length === 0 && <option value="" disabled>No problems — click Reload</option>}
            {problemList.map((p) => (
              <option key={p._id} value={p._id}>{p.title} ({p.difficulty})</option>
            ))}
          </select>
          {problemList.length === 0 && (
            <button type="button" onClick={refreshProblems} className="rounded-lg bg-gray-700 hover:bg-gray-600 px-3 py-1.5 text-sm text-white">Reload problems</button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={handleLanguageChange}
            className="rounded bg-gray-800 border border-gray-700 px-3 py-1.5 text-sm text-white"
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="cpp">C++</option>
            <option value="java">Java</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-400">
            <input type="checkbox" checked={blurPartner} onChange={(e) => setBlurPartner(e.target.checked)} />
            Blur partner code
          </label>
          <button onClick={handleRun} className="rounded-lg bg-gray-600 hover:bg-gray-500 px-4 py-1.5 text-sm">Run</button>
          <button onClick={handleSubmit} className="rounded-lg bg-brand-600 hover:bg-brand-500 px-4 py-1.5 text-sm">Submit</button>
          <div className="flex items-center gap-1">
            <button
              onClick={webrtc.isConnected ? webrtc.stopAudio : webrtc.startAudio}
              className={`rounded-lg px-3 py-1.5 text-sm ${webrtc.isConnected ? 'bg-green-700' : 'bg-gray-600'} hover:opacity-90`}
            >
              {webrtc.isConnected ? 'Leave audio' : 'Join audio'}
            </button>
            {webrtc.isConnected && (
              <button onClick={webrtc.toggleMute} className="rounded-lg bg-gray-600 px-3 py-1.5 text-sm">
                {webrtc.isMuted ? 'Unmute' : 'Mute'}
              </button>
            )}
          </div>
        </div>
      </div>

      {webrtc.remoteStream && <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />}

      <div className="flex-1 flex min-h-[400px] gap-4">
        <div className="flex-1 flex flex-col min-w-0 min-h-[360px]">
          {problem ? (
            <div className="rounded-xl bg-gray-900 border border-gray-700 p-4 mb-2 overflow-auto max-h-52 shadow-inner">
              <h3 className="font-medium text-brand-400">{problem.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded ${problem.difficulty === 'easy' ? 'bg-green-900' : problem.difficulty === 'medium' ? 'bg-yellow-900' : 'bg-red-900'}`}>{problem.difficulty}</span>
              <p className="text-gray-300 text-sm mt-2 whitespace-pre-wrap">{problem.description}</p>
            </div>
          ) : (
            <div className="rounded-xl bg-gray-900/80 border border-gray-700 border-dashed p-6 mb-2 text-center text-gray-500 text-sm">
              Select a problem from the dropdown above to see description and run code.
            </div>
          )}
          <div className={`flex-1 min-h-[280px] rounded-xl overflow-hidden ${blurPartner ? 'blur-sm pointer-events-none select-none' : ''}`}>
            <CodeEditor value={code} onChange={handleCodeChange} language={language} height="100%" />
          </div>
          {runResult && (
            <div className="mt-2 rounded-lg bg-gray-900 border border-gray-800 p-4 overflow-auto max-h-48">
              <p className={`font-medium ${runResult.status === 'ac' ? 'text-green-400' : 'text-red-400'}`}>
                {runResult.status === 'ac' ? 'Accepted' : runResult.status === 'wa' ? 'Wrong Answer' : runResult.status === 'tle' ? 'Time Limit' : runResult.error || 'Error'}
              </p>
              {runResult.tests?.map((t, i) => (
                <p key={i} className="text-sm text-gray-400">Test {i + 1}: {t.passed ? 'Pass' : 'Fail'}</p>
              ))}
              {runResult.aiFeedback && (
                <div className="mt-2 text-sm text-gray-300 border-t border-gray-700 pt-2">
                  <p>Time: {runResult.aiFeedback.timeComplexity} | Space: {runResult.aiFeedback.spaceComplexity}</p>
                  <p>Score: {runResult.aiFeedback.qualityScore}/100. {runResult.aiFeedback.feedbackText}</p>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="w-80 flex flex-col rounded-lg bg-gray-900 border border-gray-800 overflow-hidden">
          <div className="p-2 border-b border-gray-800 font-medium text-gray-300">Chat</div>
          <div className="flex-1 overflow-auto p-2 space-y-2">
            {chatMessages.map((m, i) => (
              <div key={i} className="text-sm">
                <span className="text-brand-400">{m.username}:</span> {m.text}
              </div>
            ))}
          </div>
          <div className="flex gap-1 p-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChat()}
              placeholder="Message..."
              className="flex-1 rounded bg-gray-800 border border-gray-700 px-2 py-1.5 text-sm text-white placeholder-gray-500"
            />
            <button onClick={sendChat} className="rounded bg-brand-600 px-3 py-1.5 text-sm">Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
