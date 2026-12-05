import weeks from "../seeds/weeks.html?raw";
import morse from "../seeds/morse.html?raw";
import tape8 from "../seeds/tape8.html?raw";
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
    "seed-weeks",
    "四千周 Life in Weeks",
    "输入生日，看这一生摊开成四千个星期格",
    "editorial-serif",
    ["editorial-serif", "body-sans"],
    weeks,
  ),
  seed(
    "seed-morse",
    "摩尔斯翻牌 Morse Pairs",
    "做一个记忆配对游戏，把字母和它的摩尔斯电码翻牌配对",
    "terminal-crt",
    ["mono"],
    morse,
  ),
  seed(
    "seed-tape8",
    "TAPE-8 可编程卡带",
    "做一个能出声的步进音序器，做成一盘可以编程的卡带",
    "neo-brutalist",
    ["grotesk", "body-sans"],
    tape8,
  ),
];

export function findSeed(id: string): Seed | undefined {
  return SEEDS.find((item) => item.id === id);
}

export function isSeedId(id: string): boolean {
  return id.startsWith("seed-");
}
