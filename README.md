# PassForge — Password Generator & Strength Checker 🔐

**Live demo:** https://passforge-dilawars-projects-825d5766.vercel.app/

Most passwords are weak — and most people have no idea how weak. **PassForge** is a
free, no-sign-up password generator and strength checker that shows you exactly how
long your password would survive an attack, in plain English.

## What it does

- **Secure password generator** — length 8–64, toggle lowercase / uppercase / digits /
  symbols, exclude look-alike characters (I, l, 1, O, 0). Generates 5 at a time, each
  with its entropy score and one-click copy. Built on `crypto.getRandomValues()`,
  with every selected character type guaranteed to appear.
- **Memorable passphrases** — 3–8 random words from a ~250-word list, with separator
  choice (-, _, ., space), capitalization and an optional number
  (e.g. `Correct-Horse-Battery-Staple-42`).
- **Live strength checker** — paste any password and get an instant 0–100 score with
  a score ring, entropy in bits, and a verdict from *Very weak* to *Very strong*.
- **Crack-time estimates** — how long four kinds of attack would take: throttled
  online login (10 guesses/sec), fast online attack, offline single-GPU attack and
  an offline GPU cluster.
- **Six security checks** — length ≥ 12, character variety, not a common password,
  no keyboard/number sequences (abc, 123, qwerty), no 3+ repeated characters, no
  year/date pattern — plus plain-English suggestions for making it stronger.
- **Session history** — generated passwords are listed for this tab only, kept in
  memory (never saved to disk), with one-click clear.
- **Private by design** — 100% client-side. Nothing is uploaded, stored or logged.
  Your passwords never leave your device.

## How the math works

Entropy = password length × log₂(charset size). A 16-character password using all
four character types has ~105 bits of entropy — at 10 billion guesses per second it
would still take over a trillion years to try half the combinations. The score
combines entropy (60%) with the six checks (40%); a password on the common-password
list is capped at 15/100 no matter how it looks. See `lib/password.ts` — pure
functions, unit-tested (e.g. `password123` scores ~7 "Very weak", a 16-char mixed
password scores 90+ "Very strong").

## Tech stack

- **Next.js 14** (App Router) + **React 18**
- **TypeScript**
- **Tailwind CSS**
- No backend, no database, no API keys — runs entirely in the browser.

## Run it locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

```bash
npm run build && npm start   # production build
```

## License

MIT — free to use and adapt.
