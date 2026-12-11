// Shared look for the Evangelion layout. Palette and type follow Evangelion UI
// (https://www.ff.bio/ui/evangelion, MIT): the "Original" theme's tokens.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, playSound } from "herdr";

// Colours come from the active theme (theme()), so Modern, Mono or any other
// theme recolours the layout. The Original hex values are the fallback.
const T = (name, fallback) => { const v = theme()?.[name]; return typeof v === "string" && v ? v : fallback; };
// The theme colour at a given alpha (two hex digits), for borders and washes.
const A = (name, fallback, alpha) => T(name, fallback).slice(0, 7) + alpha;

export const C = {
  get bg() { return T("background", "#060405"); },     // --eu-bg
  get surf() { return T("chrome", "#0b0607"); },       // --eu-surface
  get surf2() { return T("popover", "#12090a"); },     // --eu-surface-2
  get amber() { return T("accent", "#f08724"); },      // --eu-accent: live values
  get line() { return A("accent", "#f08724", "80"); }, // --eu-border (50%)
  get soft() { return A("accent", "#f08724", "3d"); }, // --eu-border-soft (24%)
  get wash() { return A("accent", "#f08724", "14"); }, // a faint accent fill for selected rows
  get ink() { return T("foreground", "#f4e8dc"); },    // --eu-ink
  get muted() { return T("muted", "#9a918a"); },       // --eu-muted
  get dim() { return T("dim", "#655f5b"); },
  get mint() { return T("done", "#5ee39b"); },         // --eu-mint: nominal
  get red() { return T("blocked", "#e31c18"); },       // --eu-alert
  get redLift() { return A("blocked", "#e31c18", "40"); }, // --eu-alert-lift
  get blue() { return T("ansi4", "#4c96ff"); },        // --eu-blue
};

export const F = {
  telop: "Barlow Condensed",   // labels
  display: "League Gothic",    // big numbers and titles
  mono: "Share Tech Mono",     // readouts
  kanji: "Hiragino Mincho ProN",
};

// Each agent state: its colour, kanji and English label.
export const STATE = {
  working: { get color() { return T("working", C.amber); }, jp: "稼働中", en: "ACTIVE" },
  blocked: { get color() { return T("blocked", C.red); }, jp: "警告", en: "NEEDS YOU" },
  done: { get color() { return T("done", C.mint); }, jp: "完了", en: "COMPLETE" },
  idle: { get color() { return T("idle", C.dim); }, jp: "待機", en: "STANDBY" },
  unknown: { get color() { return T("unknown", C.dim); }, jp: "不明", en: "UNKNOWN" },
};
export const state = (s) => STATE[s] ?? STATE.unknown;

// The kit's alarm blink: on/off on a 500 ms beat, well under the 3 Hz cap.
export const blink = (el) => el.loop("opacity", { from: 0.25, to: 1, period: 1000 });

export const telop = (text, size = 12, color = C.ink) =>
  div().font_family(F.telop).font_semibold().text_size(size).text_color(color).child(String(text).toUpperCase());

export const mono = (text, size = 11, color = C.muted) =>
  div().font_family(F.mono).text_size(size).text_color(color).child(String(text));

export const kanji = (text, size = 11, color = C.amber) =>
  div().font_family(F.kanji).font_bold().text_size(size).text_color(color).child(text);

// A section heading: kanji over English with an amber rule running to the right.
export const heading = (jp, en, right) =>
  h_flex().w_full().px(10).pt(10).pb(6).gap(6).items_center()
    .child(kanji(jp, 12))
    .child(telop(en, 11, C.amber))
    .child(div().flex_1().h(1).bg(C.soft))
    .when(right != null, (el) => el.child(mono(right, 11, C.amber)));

export const pad2 = (n) => String(n).padStart(2, "0");

// Elapsed time as T+MM:SS, or T+HH:MM past an hour.
export function elapsed(since, now = Date.now()) {
  if (!since) return "T+--:--";
  const s = Math.max(0, Math.floor((now - since) / 1000));
  if (s < 3600) return `T+${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
  return `T+${pad2(Math.floor(s / 3600))}h${pad2(Math.floor((s % 3600) / 60))}`;
}

// Hexagons (the kit's Hex Field and Emergency Hex), drawn in a colour.
// kind: "" filled, "line" outline, "warn" outline with an exclamation mark.
export const hex = (kind, size, color) =>
  svg(`mods/evangelion/hex${kind ? "-" + kind : ""}.svg`).w(size).h(Math.round(size * 25 / 24)).text_color(color);

// Sound cues, rendered from the kit's Web Audio recipes (sfx.ts) into MP3s.
// click: a press. select: a choice changes. confirm: an action completes.
// alert: an alarm raises. cut: a hard state change (close, zoom).
// On by default; the footer's SFX switch turns them off for every view.
const SFX_KEY = "eva.sfx";
export function sfxOn() {
  try { return localStorage.getItem(SFX_KEY) !== "off"; } catch { return true; }
}
export function setSfx(on) {
  try { localStorage.setItem(SFX_KEY, on ? "on" : "off"); } catch {}
}
export function sfx(kind) {
  if (!sfxOn()) return;
  try { playSound(`mods/evangelion/sfx/${kind}.mp3`); } catch {}
}

// Drop a status glyph from an agent's terminal title.
export const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").trim();
