import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName ?? '');
      setUsername(user.username ?? '');
    }
  }, [user]);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setSaving(true);
    try {
      await updateProfile({ displayName, username });
      setMessage('Saved. Your data is stored in MongoDB (users collection).');
    } catch (err) {
      setMessage(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-100">Profile</h1>
      <p className="text-sm text-gray-500">
        Your account data is stored in the database (MongoDB <code className="bg-gray-800 px-1 rounded">users</code> collection). You can view and edit it here.
      </p>
      <form onSubmit={handleSave} className="rounded-2xl bg-gray-900/80 border border-gray-800 p-6 space-y-4 shadow-xl shadow-black/20">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Email</label>
          <input
            type="email"
            value={user?.email ?? ''}
            disabled
            className="w-full rounded-lg bg-gray-800 border border-gray-700 px-4 py-2 text-gray-400 cursor-not-allowed"
          />
          <p className="text-xs text-gray-500 mt-1">Email cannot be changed.</p>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg bg-gray-800 border border-gray-700 px-4 py-2 text-white focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Display name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg bg-gray-800 border border-gray-700 px-4 py-2 text-white focus:border-brand-500 focus:outline-none"
          />
        </div>
        {message && <p className={`text-sm ${message.includes('Saved') ? 'text-green-400' : 'text-red-400'}`}>{message}</p>}
        <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 hover:bg-brand-500 px-4 py-2 text-white disabled:opacity-50">
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
