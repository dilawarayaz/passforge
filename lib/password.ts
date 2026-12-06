// PassForge core engine — pure functions, fully client-side.
// No password ever leaves the device; generation uses crypto.getRandomValues.

export type StrengthLabel =
  | "Very weak"
  | "Weak"
  | "Fair"
  | "Strong"
  | "Very strong";

export interface PasswordCheck {
  id: string;
  label: string;
  passed: boolean;
  hint: string;
}

export interface Analysis {
  password: string;
  length: number;
  entropyBits: number;
  score: number; // 0-100
  label: StrengthLabel;
  crackTimes: { scenario: string; rate: string; time: string }[];
  checks: PasswordCheck[];
  suggestions: string[];
  charsetSize: number;
  isCommon: boolean;
}

// ---- character sets -------------------------------------------------------

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.<>?/~";
const AMBIGUOUS = "Il1O0|";

export interface GeneratorOptions {
  length: number;
  useLower: boolean;
  useUpper: boolean;
  useDigits: boolean;
  useSymbols: boolean;
  excludeAmbiguous: boolean;
}

export function buildCharset(opts: GeneratorOptions): string {
  let chars = "";
  if (opts.useLower) chars += LOWER;
  if (opts.useUpper) chars += UPPER;
  if (opts.useDigits) chars += DIGITS;
  if (opts.useSymbols) chars += SYMBOLS;
  if (opts.excludeAmbiguous) {
    chars = chars
      .split("")
      .filter((c) => !AMBIGUOUS.includes(c))
      .join("");
  }
  return chars;
}

function secureRandomInt(max: number): number {
  // Rejection sampling so every index is equally likely.
  const array = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let x: number;
  do {
    crypto.getRandomValues(array);
    x = array[0];
  } while (x >= limit);
  return x % max;
}

export function generatePassword(opts: GeneratorOptions): string {
  const charset = buildCharset(opts);
  if (!charset || opts.length < 1) return "";
  // Guarantee at least one char from every selected set.
  const required: string[] = [];
  const sets: string[] = [];
  if (opts.useLower) sets.push(LOWER);
  if (opts.useUpper) sets.push(UPPER);
  if (opts.useDigits) sets.push(DIGITS);
  if (opts.useSymbols) sets.push(SYMBOLS);
  for (const set of sets) {
    const clean = opts.excludeAmbiguous
      ? set.split("").filter((c) => !AMBIGUOUS.includes(c)).join("")
      : set;
    if (clean) required.push(clean[secureRandomInt(clean.length)]);
  }
  const out: string[] = [...required];
  while (out.length < opts.length) {
    out.push(charset[secureRandomInt(charset.length)]);
  }
  // Fisher–Yates shuffle with secure randomness.
  for (let i = out.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join("");
}

export function passwordEntropy(password: string): { bits: number; charset: number } {
  let charset = 0;
  if (/[a-z]/.test(password)) charset += 26;
  if (/[A-Z]/.test(password)) charset += 26;
  if (/[0-9]/.test(password)) charset += 10;
  if (/[^a-zA-Z0-9]/.test(password)) charset += 33;
  if (charset === 0) return { bits: 0, charset: 0 };
  return { bits: password.length * Math.log2(charset), charset };
}

// ---- passphrases ----------------------------------------------------------

export const WORDLIST: string[] = [
  "apple","anchor","autumn","baker","banana","barrel","basket","beach","beacon","bear",
  "beaver","bicycle","breeze","bridge","bright","bronze","bubble","bucket","butter","cactus",
  "camera","candle","canvas","canyon","carpet","carrot","castle","cedar","celery","cherry",
  "chicken","cinder","circle","citrus","clever","cliff","climate","clock","cloud","clover",
  "cobalt","coconut","coffee","comet","compass","cookie","copper","coral","cosmos","cotton",
  "cougar","cradle","crane","cricket","crystal","cucumber","cuddle","curtain","curious","daisy",
  "dancer","danger","dawn","delta","desert","diamond","dolphin","donkey","dragon","dream",
  "driver","drum","duck","eagle","earth","eclipse","echo","ember","emerald","engine",
  "falcon","feather","fiddle","fig","fire","flame","flute","forest","fortune","fox",
  "freedom","frost","galaxy","garden","garlic","gem","giant","ginger","glacier","globe",
  "golden","goose","gorilla","grape","grass","guitar","harbor","hawk","hazel","heart",
  "heaven","hedge","heron","honey","horizon","horse","hunter","ice","igloo","ink",
  "iron","island","ivory","jacket","jaguar","jasmine","jazz","jelly","journey","jungle",
  "keeper","kernel","kite","kitten","koala","ladder","lagoon","lantern","laser","laurel",
  "lavender","leaf","lemon","leopard","letter","liberty","lilac","lion","lizard","llama",
  "lotus","lucky","lunar","magnet","mango","maple","marble","marsh","meadow","melon",
  "mercury","mermaid","metal","meteor","midnight","muffin","miller","mint","mirror","mist",
  "monkey","moon","mosaic","mountain","mouse","music","mustang","napkin","nectar","needle",
  "nest","night","noble","noodle","north","nova","oak","oasis","ocean","october",
  "olive","onion","opal","orbit","orchid","otter","owl","oyster","panda","paper",
  "parrot","peach","pearl","pebble","penguin","pepper","petal","phoenix","piano","pickle",
  "picnic","pigeon","pilot","pine","pirate","planet","plum","polar","poppy","prairie",
  "prince","pumpkin","puzzle","quartz","queen","quest","rabbit","radar","rainbow","raven",
  "river","robin","rocket","rose","ruby","runner","saddle","sailor","salmon","sand",
  "sapphire","saturn","scarf","school","scout","sea","secret","seed","shadow","shark",
  "sheep","shell","shield","silver","singer","sky","sleep","smile","snake","snow",
  "solar","song","spark","spice","spirit","spring","squirrel","star","stone","storm",
  "strawberry","stream","summer","sun","sunset","surf","swan","sweet","swift","tiger",
  "timber","toast","topaz","torch","tornado","tower","trail","train","travel","treasure",
  "tree","truffle","tulip","turtle","twilight","umbrella","unicorn","valley","velvet","venus",
  "violet","violin","volcano","voyage","walnut","wander","water","wave","whale","wheat",
  "whisper","willow","wind","winter","wisdom","wolf","wonder","wood","wool","world",
  "yellow","yoga","zebra","zenith","zephyr","zinc","zipper","zone",
];

export interface PassphraseOptions {
  words: number;
  separator: string;
  capitalize: boolean;
  addNumber: boolean;
}

export function generatePassphrase(opts: PassphraseOptions): string {
  const picked: string[] = [];
  for (let i = 0; i < opts.words; i++) {
    let w = WORDLIST[secureRandomInt(WORDLIST.length)];
    if (opts.capitalize) w = w.charAt(0).toUpperCase() + w.slice(1);
    picked.push(w);
  }
  let phrase = picked.join(opts.separator);
  if (opts.addNumber) phrase += opts.separator + String(secureRandomInt(90) + 10);
  return phrase;
}

export function passphraseEntropy(wordCount: number): number {
  return wordCount * Math.log2(WORDLIST.length);
}

// ---- common passwords -----------------------------------------------------

export const COMMON_PASSWORDS = new Set([
  "password","123456","123456789","12345678","12345","1234567","1234567890","qwerty",
  "abc123","111111","123123","admin","letmein","welcome","monkey","dragon","master",
  "sunshine","princess","football","shadow","superman","michael","jesus","ninja",
  "mustang","password1","qwerty123","admin123","1234","12345678910","iloveyou","trustno1",
  "starwars","whatever","freedom","hello","charlie","thomas","jordan","tigger","robert",
  "daniel","babygirl","lovely","jessica","654321","000000","666666","121212","112233",
  "7777777","11111111","1qaz2wsx","qazwsx","passw0rd","password123","admin1","root",
  "test","guest","user","changeme","secret","access","flower","hottie","cheese",
  "diamond","golden","silver","samsung","computer","internet","cookie","summer",
]);

// ---- analysis -------------------------------------------------------------

const SEQUENCES = [
  "abcdefghijklmnopqrstuvwxyz",
  "0123456789",
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
];

function hasSequence(pw: string): boolean {
  const lower = pw.toLowerCase();
  for (const seq of SEQUENCES) {
    for (let i = 0; i <= seq.length - 3; i++) {
      const tri = seq.slice(i, i + 3);
      if (lower.includes(tri) || lower.includes([...tri].reverse().join(""))) return true;
    }
  }
  return false;
}

function hasRepeat(pw: string): boolean {
  return /(.)\1\1/.test(pw);
}

function hasDatePattern(pw: string): boolean {
  return /(19|20)\d{2}/.test(pw) || /\d{2}[\/\-.]\d{2}[\/\-.]\d{2,4}/.test(pw);
}

export function formatDuration(seconds: number): string {
  if (!isFinite(seconds)) return "effectively never";
  if (seconds < 1) return "instantly";
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)} minutes`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} hours`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1_000_000) return `${(years / 1000).toFixed(1)} thousand years`;
  if (years < 1_000_000_000) return `${(years / 1_000_000).toFixed(1)} million years`;
  return `${(years / 1_000_000_000).toFixed(1)} billion years`;
}

const ATTACK_SPEEDS = [
  { scenario: "Online attack (throttled login)", rate: 10, rateLabel: "10 guesses/sec" },
  { scenario: "Online attack (fast)", rate: 1000, rateLabel: "1,000 guesses/sec" },
  { scenario: "Offline attack (single GPU)", rate: 10_000_000_000, rateLabel: "10 billion/sec" },
  { scenario: "Offline attack (GPU cluster)", rate: 1_000_000_000_000, rateLabel: "1 trillion/sec" },
];

export function analyzePassword(password: string): Analysis {
  const { bits, charset } = passwordEntropy(password);
  const lower = password.toLowerCase();
  const isCommon = COMMON_PASSWORDS.has(lower) || COMMON_PASSWORDS.has(password);
  const len = password.length;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const sequence = hasSequence(password);
  const repeat = hasRepeat(password);
  const datePattern = hasDatePattern(password);

  const checks: PasswordCheck[] = [
    {
      id: "length",
      label: "At least 12 characters",
      passed: len >= 12,
      hint: len >= 12 ? `${len} characters — good length` : `Only ${len} characters — aim for 12+`,
    },
    {
      id: "variety",
      label: "Mix of upper, lower, digits & symbols",
      passed: hasLower && hasUpper && hasDigit && hasSymbol,
      hint: [
        hasLower ? "lowercase ✓" : "no lowercase",
        hasUpper ? "UPPERCASE ✓" : "no UPPERCASE",
        hasDigit ? "digits ✓" : "no digits",
        hasSymbol ? "symbols ✓" : "no symbols",
      ].join(" · "),
    },
    {
      id: "common",
      label: "Not a common password",
      passed: !isCommon,
      hint: isCommon ? "This is one of the most-used passwords in the world" : "Not in the top common-password list",
    },
    {
      id: "sequence",
      label: "No keyboard or number sequences",
      passed: !sequence,
      hint: sequence ? "Contains a sequence like abc, 123 or qwerty" : "No obvious sequences found",
    },
    {
      id: "repeat",
      label: "No character repeated 3+ times",
      passed: !repeat,
      hint: repeat ? "A character repeats 3 or more times in a row" : "No long repeats",
    },
    {
      id: "date",
      label: "No year or date pattern",
      passed: !datePattern,
      hint: datePattern ? "Looks like it contains a year or a date" : "No year/date pattern",
    },
  ];

  // Score: entropy carries the most weight, checks add the rest.
  let score = 0;
  score += Math.min(60, (bits / 80) * 60);
  score += checks.filter((c) => c.passed).length * (40 / checks.length);
  if (isCommon) score = Math.min(score, 15);
  score = Math.round(Math.min(100, Math.max(0, score)));

  const label: StrengthLabel =
    score < 20 ? "Very weak" : score < 40 ? "Weak" : score < 60 ? "Fair" : score < 80 ? "Strong" : "Very strong";

  const combinations = Math.pow(2, bits);
  const crackTimes = ATTACK_SPEEDS.map((a) => ({
    scenario: a.scenario,
    rate: a.rateLabel,
    time: formatDuration(combinations / 2 / a.rate),
  }));

  const suggestions: string[] = [];
  if (len < 12) suggestions.push("Make it at least 12 characters — 16 or more is even better.");
  if (!(hasLower && hasUpper && hasDigit && hasSymbol))
    suggestions.push("Mix uppercase, lowercase, numbers and symbols to grow the search space.");
  if (isCommon) suggestions.push("This password is extremely common — pick something nobody else uses.");
  if (sequence) suggestions.push("Avoid sequences like abc, 123 or qwerty — attackers try those first.");
  if (repeat) suggestions.push("Avoid repeating the same character several times in a row.");
  if (datePattern) suggestions.push("Years and dates are easy to guess — leave birthdays out of passwords.");
  if (bits < 60) suggestions.push("Use the generator above to create a random 16+ character password.");
  if (suggestions.length === 0)
    suggestions.push("Excellent — this password would take an impractical amount of time to crack. Still use a unique one per account.");

  return {
    password,
    length: len,
    entropyBits: Math.round(bits * 10) / 10,
    score,
    label,
    crackTimes,
    checks,
    suggestions,
    charsetSize: charset,
    isCommon,
  };
}
