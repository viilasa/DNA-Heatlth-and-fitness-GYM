import React, { useState } from 'react';
import { Lock } from 'lucide-react';

// The admin dashboard is stored encrypted (AES-256-GCM, key from PBKDF2-SHA256).
// File layout: salt (16 bytes) | iv (12 bytes) | ciphertext + auth tag.
// Without the passphrase the data cannot be read, even by someone who downloads the file.
const DATA_URL = '/admin-dashboard.bin';
const ITERATIONS = 600000;

async function decrypt(passphrase: string): Promise<string> {
  const res = await fetch(DATA_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error('fetch');
  const buf = new Uint8Array(await res.arrayBuffer());
  const salt = buf.slice(0, 16);
  const iv = buf.slice(16, 28);
  const data = buf.slice(28);
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
  return new TextDecoder().decode(plain);
}

const AdminDashboardPage: React.FC = () => {
  const [pass, setPass] = useState('');
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pass.trim()) return;
    setBusy(true);
    setError('');
    try {
      setHtml(await decrypt(pass.trim()));
    } catch (err) {
      setError(
        err instanceof Error && err.message === 'fetch'
          ? 'Could not load the dashboard. Please try again.'
          : 'Incorrect passphrase.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (html) {
    return (
      <div className="bg-black pt-20 md:pt-28">
        <iframe
          title="Run For Glory – Admin Dashboard"
          srcDoc={html}
          sandbox="allow-scripts allow-downloads"
          className="w-full bg-white border-0"
          style={{ height: 'calc(100vh - 5rem)' }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pt-28 md:pt-36 pb-16">
      <div className="max-w-md mx-auto px-4">
        <form onSubmit={unlock} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Lock className="w-6 h-6 text-orange-500" />
            <h1 className="text-xl font-bold uppercase tracking-wide">Admin Dashboard</h1>
          </div>
          <label htmlFor="admin-pass" className="block text-sm text-gray-400 mb-2">
            Passphrase
          </label>
          <input
            id="admin-pass"
            type="password"
            autoComplete="current-password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            className="w-full p-3 rounded-lg bg-black border border-zinc-700 text-white focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
            autoFocus
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full p-3 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-wait text-black font-bold tracking-wide transition-colors"
          >
            {busy ? 'Unlocking…' : 'Unlock'}
          </button>
          {error && <p className="mt-3 text-center text-red-400 text-sm">{error}</p>}
        </form>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
