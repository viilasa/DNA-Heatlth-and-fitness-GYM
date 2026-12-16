import React, { useState } from 'react';
import { Search } from 'lucide-react';
import registrations from '../data/runnerRegistrations.json';

// Each row: [run, name, city, tshirtSize, ageCategory, bibNumber, gender, phoneHash]
// Public fields only. Mobile numbers are stored as salted PBKDF2 hashes, never in plain text.
type Registration = [string, string, string, string, string, string, string, string];
const DATA = registrations as Registration[];

const SALT = 'c86b2dc62f60fc5c522bc0fe7c504f5b';
const ITERATIONS = 200000;
const MAX_RESULTS = 10;

async function phoneHash(p: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = Uint8Array.from(SALT.match(/../g)!, (h) => parseInt(h, 16));
  const key = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    key,
    128
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

const norm = (s: string) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
const bibKey = (s: string) => norm(s).replace(/^0+(?=\d)/, '');

async function find(q: string): Promise<Registration[] | null> {
  const digits = q.replace(/[\s()+-]/g, '');
  if (/^\d+$/.test(digits) && digits.length >= 10) {
    if (!/^(0|91|091|0091)?\d{10}$/.test(digits)) return [];
    const h = await phoneHash(digits.slice(-10));
    return DATA.filter((r) => r[7] === h);
  }
  const bib = DATA.filter((r) => bibKey(r[5]) === bibKey(q));
  if (bib.length || /^\d+$/.test(q)) return bib;
  const words = norm(q).split(' ');
  if (words.join('').length < 3) return null;
  return DATA.filter((r) => words.every((w) => norm(r[1]).includes(w)));
}

const RunnerLookupPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Registration[] | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    setResults(null);
    if (!q) {
      setMessage('Please enter a mobile number, name or BIB number.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const rows = await find(q);
      if (!rows) setMessage('Please enter at least 3 letters of the name.');
      else if (!rows.length)
        setMessage('No registration found. Please check your details or contact the organisers.');
      else if (rows.length > MAX_RESULTS)
        setMessage('Too many matches. Please enter the full name, mobile number or BIB number.');
      else setResults(rows);
    } catch {
      setMessage(
        'Unable to complete the lookup in this browser. Please open the page over https in an up-to-date browser.'
      );
    } finally {
      setBusy(false);
    }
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
          Run For <span className="text-orange-500">Glory</span> – Participant Lookup
        </h1>
        <p className="text-gray-400 mb-6">
          Find your registration using your WhatsApp/mobile number, name or BIB number.
        </p>

        <form onSubmit={search} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
          <label htmlFor="runner-q" className="block text-sm text-gray-400 mb-2">
            WhatsApp / Mobile Number, Name or BIB Number
          </label>
          <input
            id="runner-q"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter mobile number, name or BIB number"
            className="w-full p-3 text-lg rounded-lg bg-black border border-zinc-700 text-white focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
            autoFocus
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-3 w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-wait text-black font-bold tracking-wide transition-colors"
          >
            <Search className="w-5 h-5" /> {busy ? 'Searching…' : 'Search'}
          </button>
        </form>

        <div aria-live="polite">
          {message && <p className="text-gray-400 text-center p-3">{message}</p>}

          {results?.map((r, i) => (
            <div
              key={i}
              className="relative bg-white text-zinc-900 rounded-xl overflow-hidden mb-4 text-center"
            >
              <span className="absolute top-3 left-3 w-3 h-3 rounded-full bg-black ring-2 ring-inset ring-zinc-400" />
              <span className="absolute top-3 right-3 w-3 h-3 rounded-full bg-black ring-2 ring-inset ring-zinc-400" />
              <div className="bg-orange-500 px-9 py-2.5 font-extrabold italic">{r[0]}</div>
              <div
                className="pt-2 italic font-black tracking-wider leading-tight"
                style={{
                  fontFamily: 'Impact, "Arial Narrow", system-ui, sans-serif',
                  fontSize: 'clamp(4rem, 22vw, 7rem)',
                }}
              >
                {r[5]}
              </div>
              <h2 className="px-3 pb-2 text-2xl font-bold uppercase break-words">{r[1]}</h2>
              <span
                className={`inline-block mb-3 px-3 py-1 rounded-full text-sm font-bold tracking-wide ${
                  norm(r[6]) === 'male'
                    ? 'bg-[#173b60] text-[#d9edff]'
                    : norm(r[6]) === 'female'
                      ? 'bg-[#642b4b] text-[#ffe0ef]'
                      : 'bg-zinc-700 text-zinc-200'
                }`}
              >
                {r[6] || '-'}
              </span>
              <dl className="grid grid-cols-3 gap-x-2 px-3 pt-2.5 pb-3 border-t-2 border-dashed border-zinc-300">
                {[
                  ['City', r[2]],
                  ['T-shirt size', r[3]],
                  ['Age category', r[4]],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-zinc-500">{label}</dt>
                    <dd className="font-bold break-words">{value || '-'}</dd>
                  </div>
                ))}
              </dl>
              <p className="bg-zinc-900 text-white text-sm p-2">See you at the start line!</p>
            </div>
          ))}
        </div>

        <p className="text-center text-gray-500 text-sm mt-10">DNA Run For Glory · Abhijit Fitness</p>
      </div>
    </div>
  );
};

export default RunnerLookupPage;
