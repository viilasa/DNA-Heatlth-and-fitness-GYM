import React, { useState } from 'react';
import { Search } from 'lucide-react';
import registrations from '../data/runnerRegistrations.json';

// Each row: [phoneHash, run, name, city, tshirtSize, paymentStatus]
// Phone numbers are stored only as hashes, never in plain text.
type Registration = [string, string, string, string, string, string];
const DATA = registrations as Registration[];

function hashPhone(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

const statusColor = (status: string) => {
  if (status === 'Completed') return 'text-green-400 border-green-400/40';
  if (status === 'Processing') return 'text-yellow-400 border-yellow-400/40';
  return 'text-gray-300 border-gray-600';
};

const RunnerLookupPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Registration[] | null>(null);
  const [error, setError] = useState('');

  const search = (e?: React.FormEvent) => {
    e?.preventDefault();
    const phone = query.replace(/\D/g, '').slice(-10);
    if (phone.length < 10) {
      setError('Please enter the full 10-digit mobile number.');
      setResults(null);
      return;
    }
    setError('');
    const key = hashPhone(phone);
    setResults(DATA.filter((r) => r[0] === key));
  };

  return (
    <div className="min-h-screen bg-black text-white pt-20 md:pt-28 pb-16">
      <div className="max-w-2xl mx-auto px-4">
        <img
          src="/run-for-glory-banner.jpg"
          alt="DNA Run For Glory – 3 KM Fun Run, 6 KM Challenge Run, 10 KM Competitive Run, The DNA Test"
          className="w-full rounded-xl border-b-4 border-orange-500 mb-8"
        />

        <h1 className="text-2xl md:text-3xl font-bold uppercase tracking-wide mb-2">
          Run For <span className="text-orange-500">Glory</span> – Registration Lookup
        </h1>
        <p className="text-gray-400 mb-6">Enter the 10-digit mobile number you registered with.</p>

        <form onSubmit={search} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
          <input
            type="tel"
            inputMode="numeric"
            maxLength={14}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full p-3 text-lg rounded-lg bg-black border border-zinc-700 text-white focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
            autoFocus
          />
          <button
            type="submit"
            className="mt-3 w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-black font-bold tracking-wide transition-colors"
          >
            <Search className="w-5 h-5" /> Search
          </button>
        </form>

        {error && <p className="text-gray-400">{error}</p>}

        {results && results.length === 0 && (
          <p className="text-gray-400">
            No registration found for this number. Please check the number or contact the organisers.
          </p>
        )}

        {results?.map((r, i) => (
          <div
            key={i}
            className="bg-zinc-900 border border-zinc-800 border-l-4 border-l-orange-500 rounded-xl p-4 mb-3"
          >
            <h2 className="text-lg font-semibold mb-2">{r[2]}</h2>
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="text-xs px-2 py-0.5 rounded-full border border-zinc-700">{r[1]}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(r[5])}`}>{r[5]}</span>
            </div>
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
              <dt className="text-gray-400">Run</dt>
              <dd>{r[1]}</dd>
              <dt className="text-gray-400">City</dt>
              <dd>{r[3] || '-'}</dd>
              <dt className="text-gray-400">T-shirt size</dt>
              <dd>{r[4] || '-'}</dd>
              <dt className="text-gray-400">Payment</dt>
              <dd className={statusColor(r[5]).split(' ')[0]}>{r[5]}</dd>
            </dl>
          </div>
        ))}

        <p className="text-center text-gray-500 text-sm mt-10">DNA Run For Glory · Abhijit Fitness</p>
      </div>
    </div>
  );
};

export default RunnerLookupPage;
