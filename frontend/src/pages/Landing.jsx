import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Hero */}
      <header className="border-b border-gray-800 bg-gray-900/50">
        <nav className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <span className="text-xl font-bold text-brand-400">CodeCollab</span>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-gray-400 hover:text-white">Login</Link>
            <Link to="/register" className="rounded-lg bg-brand-600 hover:bg-brand-500 px-4 py-2 text-white font-medium">
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4">
        {/* Hero section */}
        <section className="relative py-24 text-center overflow-hidden rounded-3xl my-6">
          <div className="absolute inset-0 z-0">
            <img
              src="https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=1200&q=80"
              alt=""
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-gray-950/85" />
          </div>
          <div className="relative z-10">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Real-Time Collaborative Coding Platform
            </h1>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto mb-8">
              Practice DSA, pair program, and ace mock interviews — all in one place. 
              Share a room, code together, run tests, and get instant feedback.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/register" className="rounded-xl bg-brand-600 hover:bg-brand-500 px-8 py-3 text-lg font-medium text-white shadow-lg shadow-brand-900/30">
                Create free account
              </Link>
              <Link to="/login" className="rounded-xl border border-gray-500 hover:border-gray-400 px-8 py-3 text-lg font-medium text-gray-200 hover:bg-white/5">
                Sign in
              </Link>
            </div>
          </div>
        </section>

        {/* Features - 3 modes */}
        <section className="py-16 border-t border-gray-800">
          <div className="flex justify-center mb-12">
            <img
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&q=75"
              alt=""
              className="rounded-2xl object-cover h-36 w-full max-w-lg opacity-80"
            />
          </div>
          <h2 className="text-2xl font-bold text-white text-center mb-12">Three ways to collaborate</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="rounded-2xl bg-gray-900/80 border border-gray-800 p-8 hover:border-brand-500/40 transition-all duration-300 hover:shadow-lg hover:shadow-brand-900/10">
              <div className="w-12 h-12 rounded-xl bg-brand-600/20 flex items-center justify-center text-2xl mb-4">👥</div>
              <h3 className="text-lg font-semibold text-white mb-2">Collab Mode</h3>
              <p className="text-gray-400 text-sm">
                Pair programming with real-time code sync. Share a room, pick a problem, code together with Run & Submit, 
                chat, and optional voice. Toggle &quot;blur partner code&quot; for independent practice.
              </p>
            </div>
            <div className="rounded-2xl bg-gray-900/80 border border-gray-800 p-8 hover:border-amber-500/40 transition-all duration-300 hover:shadow-lg hover:shadow-amber-900/10">
              <div className="w-12 h-12 rounded-xl bg-amber-600/20 flex items-center justify-center text-2xl mb-4">⏱️</div>
              <h3 className="text-lg font-semibold text-white mb-2">Contest Mode</h3>
              <p className="text-gray-400 text-sm">
                3 random DSA problems, 25-minute timer. Independent editors per problem, auto-scoring, 
                and a live leaderboard. Problems lock with a green check when solved.
              </p>
            </div>
            <div className="rounded-2xl bg-gray-900/80 border border-gray-800 p-8 hover:border-emerald-500/40 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-900/10">
              <div className="w-12 h-12 rounded-xl bg-emerald-600/20 flex items-center justify-center text-2xl mb-4">🎤</div>
              <h3 className="text-lg font-semibold text-white mb-2">Mock Interview Mode</h3>
              <p className="text-gray-400 text-sm">
                Interviewer (read-only code, notes, hints, evaluation) and Candidate (full editor, hint requests). 
                Voice chat, structured evaluation, and a post-interview report.
              </p>
            </div>
          </div>
        </section>

        {/* Features list */}
        <section className="py-16 border-t border-gray-800">
          <h2 className="text-2xl font-bold text-white text-center mb-12">What you get</h2>
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="flex items-start gap-3 text-gray-300">
              <span className="text-brand-400 mt-0.5">✓</span>
              <span>CodeMirror editor with syntax highlighting (JavaScript, Python, C++, Java)</span>
            </div>
            <div className="flex items-start gap-3 text-gray-300">
              <span className="text-brand-400 mt-0.5">✓</span>
              <span>Real-time code sync and presence in Collab rooms</span>
            </div>
            <div className="flex items-start gap-3 text-gray-300">
              <span className="text-brand-400 mt-0.5">✓</span>
              <span>Run code against sample tests; Submit for full test cases</span>
            </div>
            <div className="flex items-start gap-3 text-gray-300">
              <span className="text-brand-400 mt-0.5">✓</span>
              <span>AI-style feedback: complexity, patterns, quality score</span>
            </div>
            <div className="flex items-start gap-3 text-gray-300">
              <span className="text-brand-400 mt-0.5">✓</span>
              <span>Voice chat (WebRTC) for Collab and Interview</span>
            </div>
            <div className="flex items-start gap-3 text-gray-300">
              <span className="text-brand-400 mt-0.5">✓</span>
              <span>Analytics: sessions, problems solved, success rate, suggestions</span>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative py-20 border-t border-gray-800 text-center overflow-hidden rounded-3xl my-6">
          <div className="absolute inset-0 z-0">
            <img
              src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80"
              alt=""
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-gray-950/80" />
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold text-white mb-4">Ready to code together?</h2>
            <p className="text-gray-300 mb-6">Create a free account and start in seconds.</p>
            <Link to="/register" className="inline-block rounded-xl bg-brand-600 hover:bg-brand-500 px-8 py-3 text-lg font-medium text-white shadow-lg shadow-brand-900/30">
              Sign up free
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-800 py-6 text-center text-gray-500 text-sm">
        CodeCollab — Collaborative coding for DSA, pair programming & mock interviews
      </footer>
    </div>
  );
}
