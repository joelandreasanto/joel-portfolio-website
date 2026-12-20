/* ============================================================================
   TOURIST TRAP — FIREBASE SETUP CALLOUT
   Shown wherever private rooms would appear when this build has no Firebase
   config: the exact VITE_FIREBASE_* keys to paste into .env.local (one tap
   to copy), where the database rules live, and a reminder that solo and
   pass-and-play need none of it. Development builds show the steps open;
   the live site keeps them folded under "Setup for the site owner".
   ============================================================================ */

import { useState } from 'react';
import { FIREBASE_ENV_KEYS, missingFirebaseEnv } from '../../net/firebaseConfig.js';
import Button from '../common/Button.jsx';

const ENV_BLOCK = FIREBASE_ENV_KEYS.map((k) => `${k.key}=${k.example}`).join('\n');
const isDev = Boolean(import.meta.env?.DEV);

function Steps() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ENV_BLOCK);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <ol className="mt-2 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
      <li>
        <span className="font-semibold text-[#F1F5F9]">1.</span> In the Firebase console, create a project, add a <span className="font-medium">Web app</span>, turn on{' '}
        <span className="font-medium">Anonymous</span> sign-in and create a <span className="font-medium">Realtime Database</span>.
      </li>
      <li>
        <span className="font-semibold text-[#F1F5F9]">2.</span> Paste these keys into <code className="rounded bg-[#0B0D11] px-1 font-mono text-[#5EEAD4]">.env.local</code> next to{' '}
        <code className="rounded bg-[#0B0D11] px-1 font-mono">package.json</code>, with the values from the web app’s config:
        <div className="relative mt-1.5">
          <pre className="tt-scroll overflow-x-auto rounded-lg border border-[#2A303B] bg-[#0B0D11] p-2.5 pr-16 font-mono text-[11px] leading-5 text-[#E2E8F0]">
            {FIREBASE_ENV_KEYS.map((k) => (
              <span key={k.key} className="block whitespace-pre">
                <span className={missingFirebaseEnv.includes(k.key) ? 'text-[#FDE68A]' : k.required ? 'text-[#5EEAD4]' : 'text-[#94A3B8]'}>{k.key}</span>=<span className="text-[#64748B]">{k.example}</span>
                {!k.required && <span className="text-[#475569]">  # optional</span>}
              </span>
            ))}
          </pre>
          <Button size="sm" variant="secondary" className="absolute right-1.5 top-1.5" onClick={copy}>
            {copied ? 'Copied ✓' : 'Copy'}
          </Button>
        </div>
      </li>
      <li>
        <span className="font-semibold text-[#F1F5F9]">3.</span> Paste <code className="rounded bg-[#0B0D11] px-1 font-mono">src/tourist-trap/net/database.rules.json</code> into the database’s Rules tab and
        publish, then restart <code className="rounded bg-[#0B0D11] px-1 font-mono">npm.cmd run dev</code>. For the live site, add the same keys as environment variables on the host.
      </li>
    </ol>
  );
}

export default function FirebaseSetupCallout({ highlight = false }) {
  return (
    <div
      className={`rounded-xl border px-3 py-2.5 transition-colors ${highlight ? 'border-[#FBBF24]/70 bg-[#FBBF24]/[0.09]' : 'border-[#FBBF24]/35 bg-[#FBBF24]/[0.05]'}`}
      role="note"
      aria-label="Online rooms setup"
    >
      <p className="text-sm font-semibold text-[#FDE68A]">🔌 Private rooms need a Firebase Realtime Database first</p>
      <p className="mt-0.5 text-xs text-[#CBD5E1]">
        This build has no Firebase keys yet{missingFirebaseEnv.length ? ` (missing ${missingFirebaseEnv.length} of ${FIREBASE_ENV_KEYS.filter((k) => k.required).length})` : ''}. Solo vs bots and local pass-and-play work fully without them.
      </p>
      {isDev ? (
        <Steps />
      ) : (
        <details className="mt-1.5 text-xs text-[#94A3B8]">
          <summary className="cursor-pointer select-none text-[#FDE68A]/90 hover:text-[#FDE68A]">Setup for the site owner</summary>
          <Steps />
        </details>
      )}
    </div>
  );
}
