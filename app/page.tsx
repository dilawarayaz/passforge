"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  analyzePassword,
  generatePassphrase,
  generatePassword,
  passphraseEntropy,
  passwordEntropy,
  type Analysis,
  type GeneratorOptions,
  type PassphraseOptions,
  type StrengthLabel,
} from "../lib/password";

type Tab = "generate" | "check";
type GenMode = "random" | "passphrase";

const LABEL_COLOR: Record<StrengthLabel, string> = {
  "Very weak": "text-red-600",
  Weak: "text-orange-600",
  Fair: "text-amber-600",
  Strong: "text-lime-600",
  "Very strong": "text-emerald-600",
};

const LABEL_BAR: Record<StrengthLabel, string> = {
  "Very weak": "bg-red-500",
  Weak: "bg-orange-500",
  Fair: "bg-amber-500",
  Strong: "bg-lime-500",
  "Very strong": "bg-emerald-500",
};

function strengthOf(bits: number): { label: StrengthLabel; score: number } {
  const score = Math.round(Math.min(100, (bits / 80) * 100));
  const label: StrengthLabel =
    score < 20 ? "Very weak" : score < 40 ? "Weak" : score < 60 ? "Fair" : score < 80 ? "Strong" : "Very strong";
  return { label, score };
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
    >
      {copied ? "✓ Copied" : label}
    </button>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left hover:border-indigo-300"
      aria-pressed={checked}
    >
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-indigo-600" : "bg-slate-300"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

function ScoreRing({ score, label }: { score: number; label: StrengthLabel }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color =
    score < 20 ? "#ef4444" : score < 40 ? "#f97316" : score < 60 ? "#f59e0b" : score < 80 ? "#84cc16" : "#10b981";
  return (
    <div className="relative h-32 w-32">
      <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold text-slate-900">{score}</span>
        <span className="text-[11px] font-semibold text-slate-500">/ 100</span>
      </div>
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("generate");
  const [mode, setMode] = useState<GenMode>("random");
  const [opts, setOpts] = useState<GeneratorOptions>({
    length: 16,
    useLower: true,
    useUpper: true,
    useDigits: true,
    useSymbols: true,
    excludeAmbiguous: false,
  });
  const [ppOpts, setPpOpts] = useState<PassphraseOptions>({
    words: 4,
    separator: "-",
    capitalize: true,
    addNumber: true,
  });
  const [generated, setGenerated] = useState<string[]>([]);
  const [sessionHistory, setSessionHistory] = useState<string[]>([]);
  const [checkInput, setCheckInput] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");

  const doGenerate = useCallback(() => {
    if (mode === "random") {
      if (!opts.useLower && !opts.useUpper && !opts.useDigits && !opts.useSymbols) {
        setError("Pick at least one character type first.");
        return;
      }
      setError("");
      const batch = Array.from({ length: 5 }, () => generatePassword(opts));
      setGenerated(batch);
      setSessionHistory((h) => [...batch, ...h].slice(0, 20));
    } else {
      setError("");
      const batch = Array.from({ length: 5 }, () => generatePassphrase(ppOpts));
      setGenerated(batch);
      setSessionHistory((h) => [...batch, ...h].slice(0, 20));
    }
  }, [mode, opts, ppOpts]);

  useEffect(() => {
    doGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const analysis: Analysis | null = useMemo(
    () => (checkInput ? analyzePassword(checkInput) : null),
    [checkInput]
  );

  const loadSample = (sample: string) => setCheckInput(sample);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">100% client-side · nothing leaves your device</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          PassForge 🔐
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">
          Generate unbreakable passwords and find out how long yours would survive
          an attack — with a live strength checker, entropy math and crack-time estimates.
        </p>
      </header>

      {/* Tabs */}
      <div className="mx-auto mt-8 flex max-w-md rounded-full bg-slate-200 p-1">
        <button
          onClick={() => setTab("generate")}
          className={`flex-1 rounded-full px-4 py-2 text-sm font-bold ${tab === "generate" ? "bg-white text-slate-900 shadow" : "text-slate-600"}`}
        >
          🛠️ Generate
        </button>
        <button
          onClick={() => setTab("check")}
          className={`flex-1 rounded-full px-4 py-2 text-sm font-bold ${tab === "check" ? "bg-white text-slate-900 shadow" : "text-slate-600"}`}
        >
          🔍 Check strength
        </button>
      </div>

      {tab === "generate" && (
        <section className="mt-6">
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Controls */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="flex rounded-full bg-slate-100 p-1">
                <button
                  onClick={() => setMode("random")}
                  className={`flex-1 rounded-full px-3 py-1.5 text-sm font-bold ${mode === "random" ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                >
                  Random password
                </button>
                <button
                  onClick={() => setMode("passphrase")}
                  className={`flex-1 rounded-full px-3 py-1.5 text-sm font-bold ${mode === "passphrase" ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                >
                  Passphrase
                </button>
              </div>

              {mode === "random" ? (
                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="length" className="text-sm font-semibold text-slate-800">
                        Length
                      </label>
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-sm font-bold text-indigo-700">
                        {opts.length} characters
                      </span>
                    </div>
                    <input
                      id="length"
                      type="range"
                      min={8}
                      max={64}
                      value={opts.length}
                      onChange={(e) => setOpts({ ...opts, length: Number(e.target.value) })}
                      className="mt-2 w-full accent-indigo-600"
                    />
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>8</span>
                      <span>16 recommended</span>
                      <span>64</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Toggle checked={opts.useLower} onChange={(v) => setOpts({ ...opts, useLower: v })} label="Lowercase (a–z)" hint="abcdefghijklmnopqrstuvwxyz" />
                    <Toggle checked={opts.useUpper} onChange={(v) => setOpts({ ...opts, useUpper: v })} label="Uppercase (A–Z)" hint="ABCDEFGHIJKLMNOPQRSTUVWXYZ" />
                    <Toggle checked={opts.useDigits} onChange={(v) => setOpts({ ...opts, useDigits: v })} label="Numbers (0–9)" hint="0123456789" />
                    <Toggle checked={opts.useSymbols} onChange={(v) => setOpts({ ...opts, useSymbols: v })} label="Symbols (!@#$…)" hint="!@#$%^&*()-_=+[]{};:,.?/~" />
                    <Toggle
                      checked={opts.excludeAmbiguous}
                      onChange={(v) => setOpts({ ...opts, excludeAmbiguous: v })}
                      label="Exclude look-alikes"
                      hint="Drops I, l, 1, O, 0 and |"
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="words" className="text-sm font-semibold text-slate-800">
                        Words
                      </label>
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-sm font-bold text-indigo-700">
                        {ppOpts.words} words · ~{Math.round(passphraseEntropy(ppOpts.words))} bits
                      </span>
                    </div>
                    <input
                      id="words"
                      type="range"
                      min={3}
                      max={8}
                      value={ppOpts.words}
                      onChange={(e) => setPpOpts({ ...ppOpts, words: Number(e.target.value) })}
                      className="mt-2 w-full accent-indigo-600"
                    />
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>3</span>
                      <span>4 recommended</span>
                      <span>8</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-slate-800">Separator</label>
                    <div className="mt-2 flex gap-2">
                      {["-", "_", ".", " "].map((s) => (
                        <button
                          key={s === " " ? "space" : s}
                          onClick={() => setPpOpts({ ...ppOpts, separator: s })}
                          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-bold ${ppOpts.separator === s ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`}
                        >
                          {s === " " ? "space" : s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Toggle checked={ppOpts.capitalize} onChange={(v) => setPpOpts({ ...ppOpts, capitalize: v })} label="Capitalize words" hint="correct-horse → Correct-Horse" />
                    <Toggle checked={ppOpts.addNumber} onChange={(v) => setPpOpts({ ...ppOpts, addNumber: v })} label="Add a random number" hint="Appends a 2-digit number at the end" />
                  </div>
                  <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                    Passphrases are easy to remember and hard to crack — 4 random words from a
                    list of ~250 give about 8 bits of entropy each, far more than most passwords.
                  </p>
                </div>
              )}

              {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
              <button
                onClick={doGenerate}
                className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow hover:bg-indigo-700"
              >
                🎲 Generate 5 new {mode === "random" ? "passwords" : "passphrases"}
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">
                Generated with crypto.getRandomValues() — cryptographically secure, never sent anywhere.
              </p>
            </div>

            {/* Results */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
              <h2 className="text-lg font-bold text-slate-900">Your passwords</h2>
              <p className="text-sm text-slate-500">Tap “Check” to run any of them through the strength checker.</p>
              <div className="mt-4 space-y-3">
                {generated.map((pw, i) => {
                  const { bits } = passwordEntropy(pw);
                  const s = strengthOf(bits);
                  return (
                    <div key={`${pw}-${i}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 break-all font-mono text-sm font-semibold text-slate-900 sm:text-base">
                          {pw}
                        </code>
                        <CopyButton text={pw} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${LABEL_COLOR[s.label]}`}>
                          {s.label}
                        </span>
                        <span className="text-xs text-slate-500">~{Math.round(bits)} bits of entropy</span>
                        <span className="text-xs text-slate-500">{pw.length} chars</span>
                        <button
                          onClick={() => {
                            setCheckInput(pw);
                            setTab("check");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="ml-auto rounded-full border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                        >
                          Check →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {sessionHistory.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800">This session ({sessionHistory.length})</h3>
                    <button
                      onClick={() => setSessionHistory([])}
                      className="text-xs font-bold text-red-600 hover:underline"
                    >
                      Clear all
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">Kept only in this tab&apos;s memory — never saved to disk or sent anywhere.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {sessionHistory.map((pw, i) => (
                      <button
                        key={`${pw}-${i}`}
                        onClick={() => {
                          setCheckInput(pw);
                          setTab("check");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="max-w-full truncate rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-xs text-slate-600 hover:border-indigo-300"
                        title={pw}
                      >
                        {pw}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {tab === "check" && (
        <section className="mt-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <label htmlFor="pw-input" className="text-sm font-bold text-slate-800">
              Paste a password to test it
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="pw-input"
                type={showPw ? "text" : "password"}
                value={checkInput}
                onChange={(e) => setCheckInput(e.target.value)}
                placeholder="Type or paste a password…"
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 font-mono text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                onClick={() => setShowPw(!showPw)}
                className="shrink-0 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {showPw ? "🙈 Hide" : "👁️ Show"}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Checked entirely in your browser — nothing is uploaded, stored or logged.
              Try a sample:{" "}
              <button className="font-bold text-indigo-600 hover:underline" onClick={() => loadSample("password123")}>password123</button>
              {" · "}
              <button className="font-bold text-indigo-600 hover:underline" onClick={() => loadSample("Tr0ub4dor&3")}>Tr0ub4dor&amp;3</button>
              {" · "}
              <button className="font-bold text-indigo-600 hover:underline" onClick={() => loadSample("correct-horse-battery-staple")}>correct-horse-battery-staple</button>
            </p>

            {analysis ? (
              <div className="mt-6">
                <div className="grid gap-6 md:grid-cols-3">
                  <div className="flex flex-col items-center rounded-2xl bg-slate-50 p-5">
                    <ScoreRing score={analysis.score} label={analysis.label} />
                    <p className={`mt-3 text-sm font-bold ${LABEL_COLOR[analysis.label]}`}>{analysis.label}</p>
                    <div className="mt-4 grid w-full grid-cols-2 gap-2 text-center">
                      <div className="rounded-xl bg-white px-2 py-2">
                        <p className="text-lg font-extrabold text-slate-900">{analysis.entropyBits}</p>
                        <p className="text-[11px] font-semibold text-slate-500">entropy bits</p>
                      </div>
                      <div className="rounded-xl bg-white px-2 py-2">
                        <p className="text-lg font-extrabold text-slate-900">{analysis.length}</p>
                        <p className="text-[11px] font-semibold text-slate-500">characters</p>
                      </div>
                    </div>
                    <div className="mt-3 w-full">
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full ${LABEL_BAR[analysis.label]}`} style={{ width: `${analysis.score}%` }} />
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] font-semibold text-slate-400">
                        <span>0</span><span>50</span><span>100</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-5 md:col-span-2">
                    <h3 className="font-bold text-slate-900">⏱️ How long would it take to crack?</h3>
                    <div className="mt-3 space-y-2">
                      {analysis.crackTimes.map((c) => (
                        <div key={c.scenario} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-2.5">
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{c.scenario}</p>
                            <p className="text-xs text-slate-400">{c.rate}</p>
                          </div>
                          <span className="text-sm font-extrabold text-slate-900">{c.time}</span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-slate-400">
                      Estimates assume the attacker tries half of all possible combinations on average.
                      A leaked password database can be cracked far faster than a live login page.
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <div>
                    <h3 className="font-bold text-slate-900">✅ Checks</h3>
                    <ul className="mt-3 space-y-2">
                      {analysis.checks.map((c) => (
                        <li key={c.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${c.passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                            {c.passed ? "✓" : "✕"}
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-slate-800">{c.label}</span>
                            <span className="block text-xs text-slate-500">{c.hint}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">💡 How to make it stronger</h3>
                    <ul className="mt-3 space-y-2">
                      {analysis.suggestions.map((s, i) => (
                        <li key={i} className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                          {s}
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => {
                        setTab("generate");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
                    >
                      Generate a stronger one →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                <p className="text-4xl">🔍</p>
                <p className="mt-2 font-bold text-slate-700">Enter a password above to see its score</p>
                <p className="mt-1 text-sm text-slate-500">
                  You&apos;ll get an entropy score, six security checks and crack-time estimates for four kinds of attack.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: "🔒",
            title: "Nothing leaves your device",
            body: "Generation and checking run entirely in your browser with JavaScript. No server, no database, no tracking — your passwords are never uploaded.",
          },
          {
            icon: "🎲",
            title: "Real randomness",
            body: "Passwords are built with crypto.getRandomValues(), the browser's cryptographically secure random source — not Math.random(). Every character type you pick is guaranteed to appear.",
          },
          {
            icon: "🧠",
            title: "Rememberable option",
            body: "Prefer something you can type? The passphrase mode builds memorable word combinations like Correct-Horse-Battery-Staple-42 that are still extremely hard to crack.",
          },
        ].map((c) => (
          <div key={c.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-2xl">{c.icon}</p>
            <h3 className="mt-2 font-bold text-slate-900">{c.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{c.body}</p>
          </div>
        ))}
      </section>

      <footer className="mt-10 text-center text-xs text-slate-400">
        <p>
          PassForge — free password generator &amp; strength checker. Built with Next.js, React, TypeScript &amp; Tailwind CSS.
          A strong password is unique per account — consider a password manager for storing them.
        </p>
      </footer>
    </main>
  );
}
