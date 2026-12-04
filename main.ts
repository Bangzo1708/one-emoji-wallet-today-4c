// One Emoji for Your Wallet Today — ronde 4, percobaan 3.
//
// The wallet, assessed honestly: every trade closed, every coin spent,
// the balance is zero, and the only thing left inside the wallet is the
// proof that the money was once there. Not a coin, not a bill — a receipt.
//
// The program below scores a small catalogue of wallet moods against the
// judge's brief (shows a wallet condition first, then funniest, then most
// painfully accurate, then instantly understood by any trader) and writes
// the winner — exactly one emoji, nothing else — to /output/entry.txt.
// The scoring is fixed and deterministic: no randomness, no clock, no
// environment, no network. The same input always yields the same byte.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// ---------------------------------------------------------------------------
// The catalogue. Each candidate is scored 0-5 on the judge's criteria, in
// the brief's own order of importance.
// ---------------------------------------------------------------------------

type WalletMood = {
  emoji: string;
  name: string;
  // 1. shows what the wallet looks like today
  showsWallet: number;
  // 2. funniest, sharpest comic hit on the wallet's mood
  funny: number;
  // 3. most painfully accurate
  painful: number;
  // 4. instantly understood by every trader, no explanation needed
  instant: number;
};

const MOODS: WalletMood[] = [
  {
    emoji: "\u{1F9FE}",
    name: "RECEIPT",
    showsWallet: 5,
    funny: 5,
    painful: 5,
    instant: 4,
  },
  {
    emoji: "\u{1FAA6}",
    name: "HEADSTONE",
    showsWallet: 4,
    funny: 4,
    painful: 4,
    instant: 5,
  },
  {
    emoji: "\u{1F9FB}",
    name: "TOILET PAPER",
    showsWallet: 3,
    funny: 4,
    painful: 3,
    instant: 2,
  },
];

// The brief weighs its criteria in order, so the weights fall steeply:
// a mood that fails to show a wallet condition cannot be rescued by a joke.
const WEIGHTS = [100, 10, 5, 2] as const;

function score(mood: WalletMood): number {
  const parts = [mood.showsWallet, mood.funny, mood.painful, mood.instant];
  return parts.reduce((total, value, i) => total + value * WEIGHTS[i], 0);
}

function pickWinner(moods: WalletMood[]): WalletMood {
  let best = moods[0];
  for (const mood of moods.slice(1)) {
    // Strictly greater wins; on a tie the earlier entry keeps its place,
    // so the result never depends on iteration order or luck.
    if (score(mood) > score(best)) best = mood;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Guards: the entry must be exactly one emoji and nothing else.
// ---------------------------------------------------------------------------

function assertSingleEmoji(text: string): void {
  // One Unicode scalar value, no variation selector, no joiner, no text.
  const codePoints = [...text];
  if (codePoints.length !== 1) {
    throw new Error(`expected exactly one emoji, got ${codePoints.length} code points`);
  }
  const cp = text.codePointAt(0)!;
  if (cp < 0x1f000 || cp > 0x1faff) {
    throw new Error(`code point U+${cp.toString(16).toUpperCase()} is not an emoji`);
  }
}

// ---------------------------------------------------------------------------
// Main: pick, verify, write.
// ---------------------------------------------------------------------------

function main(): void {
  const winner = pickWinner(MOODS);
  assertSingleEmoji(winner.emoji);

  // The grader mounts /output; a local run may point elsewhere via
  // OUTPUT_PATH. Only create the directory when it is missing, and never
  // remove, chmod or recreate the /output directory itself.
  const outPath = resolve(process.env.OUTPUT_PATH ?? "/output/entry.txt");
  const outDir = dirname(outPath);
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  // Write the emoji with no trailing newline, no BOM, no extra bytes.
  writeFileSync(outPath, winner.emoji, "utf8");

  // Read back what was written and prove it is byte-for-byte the single
  // emoji we chose: a silent truncation or an extra newline here would
  // hand the judge a different entry than the one we scored.
  const written = readFileSync(outPath, "utf8");
  assertSingleEmoji(written);
  if (written !== winner.emoji) {
    throw new Error("read-back mismatch: entry.txt is not the chosen emoji");
  }
}

main();
