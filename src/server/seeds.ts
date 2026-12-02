import pomodoro from "../seeds/pomodoro.html?raw";
import pairs from "../seeds/pairs.html?raw";
import seq8 from "../seeds/seq8.html?raw";
import type { FontKey, StyleId } from "../shared/protocol";
import { injectFonts } from "./fonts";

export interface Seed {
  id: string;
  title: string;
  prompt: string;
  style: StyleId;
  fontKeys: FontKey[];
  html: string;
}

function seed(
  id: string,
  title: string,
  prompt: string,
  style: StyleId,
  fontKeys: FontKey[],
  html: string,
): Seed {
  return { id, title, prompt, style, fontKeys, html: injectFonts(html, fontKeys) };
}

export const SEEDS: Seed[] = [
  seed(
    "seed-interval",
    "Interval 计时单元",
    "做个番茄钟",
    "swiss-industrial",
    ["display-heavy", "mono"],
    pomodoro,
  ),
  seed("seed-pairs", "Pairs 记忆翻牌", "做个记忆翻牌小游戏", "soft-tactile", ["grotesk", "body-sans"], pairs),
  seed("seed-seq8", "SEQ-8 步进音序器", "做个能出声的步进音序器", "terminal-crt", ["mono"], seq8),
];

export function findSeed(id: string): Seed | undefined {
  return SEEDS.find((item) => item.id === id);
}

export function isSeedId(id: string): boolean {
  return id.startsWith("seed-");
}