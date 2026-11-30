// v27 · Art of Agriculture — Plant Superpowers #1: "The Shy Plant" (Mimosa pudica), EN, 9:16.
// Host: «باغبون کوچولو» rig (src/presenter, the user's own painted body + hands), voice Ryan Quin (src/v27/vo.json).
// Real footage (Pixabay / Unsplash, src/v27/footage.json) + green/pink motion graphics; the pulvinus science is drawn in code.
// Channel rules: big keywords only, moving logo watermark + faint text mark, mid-video like/subscribe from the host,
// end = only like + subscribe card (no narration), short hold.
import React from "react";
import { AbsoluteFill, Audio, Composition, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FootageTime, Media, type Manifest } from "../footage/footage";
import { talkAt, type Mood } from "../presenter/PoseFarmer";
import { RigFarmer, type ArmTrack } from "../presenter/RigFarmer";
import manJson from "./footage.json";
import voJson from "./vo.json";

const MAN = manJson as unknown as Manifest;
type VW = { w: string; s: number; e: number; line: number };
const VO = voJson as unknown as { total: number; segs: { n: number; start: number; end: number }[]; words: VW[] };
const W = 1080, H = 1920, FPS = 30;
const PINK = "#f37fbf", PINK2 = "#ffb3da", LEAF = "#8fd14f", LEAF2 = "#c8f08a", CREAM = "#fbf7ee", DEEP = "#0d1a0f", RED = "#e8463c", WATER = "#5cc8ff";
const DISP = "Anton27", CAP = "Oswald27";
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const S = (n: number) => VO.segs.find((s) => s.n === n)!.start;
const Wd = (n: number, word: string, k = 0) => VO.words.filter((w) => w.line === n && norm(w.w) === norm(word))[k]?.s ?? S(n);
const LAST = VO.words[VO.words.length - 1].e;
const END0 = +(LAST + 0.5).toFixed(2); // end card starts
const END = +(END0 + 2.9).toFixed(2);

const fh = delayRender("v27 fonts");
Promise.all([
  new FontFace(DISP, `url('${staticFile("fonts/Anton-Regular.ttf")}') format('truetype')`).load(),
  new FontFace(CAP, `url('${staticFile("fonts/Oswald.ttf")}') format('truetype')`, { weight: "200 700" }).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch((e) => { console.error(e); continueRender(fh); });

// ---------- helpers ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lin = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const eio = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x: number) => { x = clamp(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const bounceOut = (x: number) => { x = clamp(x); const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const vis = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => Math.min(lin(t, a, a + fi), 1 - lin(t, b - fo, b));
const C = (k: string) => MAN.clips[k];
const shadow = "0 6px 24px rgba(0,0,0,.7), 0 2px 4px rgba(0,0,0,.65)";

type MP = { k: string; at: number; until: number; focus?: [number, number]; pan?: [number, number]; zoom?: number; push?: number; from?: number; rate?: number };
const M: React.FC<MP & { w?: number; h?: number }> = ({ k, at, until, focus, pan, zoom = 1.04, push, from = 0, rate = 1, w = W, h = H }) => (
  <Media clip={C(k)} name={k} t0={at} len={until - at} w={w} h={h} focus={focus ?? C(k)?.focus} pan={pan} zoom={zoom} push={push} from={from} rate={rate} grade="vivid" />
);

// ---------- timeline (all from the narration) ----------
const T = {
  intro: [0, S(1)],
  meet: [S(1), S(2)],
  touch: [S(2), S(3) - 0.05],
  replay: [S(3) - 0.05, Wd(3, "and") - 0.1],
  faint: [Wd(3, "and") - 0.1, S(4) - 0.05],
  nerves: [S(4) - 0.05, S(5) - 0.05],
  cta: [S(5) - 0.05, S(6) - 0.1],
  water: [S(6) - 0.1, S(7) - 0.1],
  diagram: [S(7) - 0.1, Wd(8, "the", 5) - 0.1],
  drops: [Wd(8, "the", 5) - 0.1, S(9) - 0.05],
  dead: [S(9) - 0.05, Wd(9, "bugs") - 0.1],
  bugs: [Wd(9, "bugs") - 0.1, Wd(9, "go") - 0.1],
  hopper: [Wd(9, "go") - 0.1, S(10) - 0.1],
  learn: [S(10) - 0.1, S(11) - 0.1],
  outro: [S(11) - 0.1, END0],
  end: [END0, END],
};
type K = keyof typeof T;
const on = (t: number, k: K, pre = 0.4) => t >= T[k][0] - pre && t < T[k][1] + 0.05;

// scene layer with a varied entrance (the new shot covers the old one)
type Enter = "cut" | "whip" | "zoom" | "iris" | "up" | "fade";
const Layer: React.FC<{ t: number; id: K; enter?: Enter; dir?: 1 | -1; ix?: number; iy?: number; children: React.ReactNode }> = ({ t, id, enter = "cut", dir = 1, ix = 540, iy = 900, children }) => {
  const [a, b] = T[id];
  if (t < a - 0.01 || t >= b + 0.05) return null;
  const p = eio(lin(t, a, a + 0.38));
  let style: React.CSSProperties = {};
  if (enter === "whip") style = { transform: `translateX(${(1 - p) * W * dir}px)`, filter: p < 1 ? `blur(${(1 - p) * 26}px)` : undefined };
  if (enter === "zoom") style = { transform: `scale(${1.35 - 0.35 * eo(lin(t, a, a + 0.4))})`, opacity: lin(t, a, a + 0.18) };
  if (enter === "up") style = { transform: `translateY(${(1 - p) * H}px)` };
  if (enter === "fade") style = { opacity: lin(t, a, a + 0.35) };
  if (enter === "iris") style = { clipPath: `circle(${eo(lin(t, a, a + 0.5)) * 1500}px at ${ix}px ${iy}px)` };
  return <AbsoluteFill style={{ overflow: "hidden", ...style }}>{children}</AbsoluteFill>;
};

// ---------- small FX ----------
const Big: React.FC<{ t: number; text: string; at: number; until: number; y: number; size?: number; color?: string; rot?: number; stamp?: boolean }> = ({ t, text, at, until, y, size = 150, color = CREAM, rot = 0, stamp }) => {
  const o = vis(t, at - 0.05, until, 0.12, 0.2);
  if (o <= 0) return null;
  const p = stamp ? 1 + 0.6 * (1 - eo(lin(t, at - 0.05, at + 0.18))) : back(lin(t, at - 0.05, at + 0.3));
  return (
    <div style={{ position: "absolute", left: 0, width: W, top: y, textAlign: "center", fontFamily: DISP, fontSize: size, lineHeight: 1, color, letterSpacing: 3,
      textShadow: shadow, opacity: o, transform: `rotate(${rot}deg) scale(${stamp ? p : 0.6 + 0.4 * p})`, WebkitTextStroke: "4px rgba(10,20,10,.55)", paintOrder: "stroke fill" }}>{text}</div>
  );
};
const Sparkle: React.FC<{ t: number; at: number; x: number; y: number; size?: number; color?: string }> = ({ t, at, x, y, size = 1, color = "#fff" }) => {
  const p = lin(t, at, at + 0.7);
  if (p <= 0 || p >= 1) return null;
  const s = Math.sin(p * Math.PI) * size;
  return (
    <svg width={240} height={240} viewBox="-120 -120 240 240" style={{ position: "absolute", left: x - 120, top: y - 120, transform: `rotate(${p * 90}deg) scale(${s})`, filter: `drop-shadow(0 0 18px ${color})` }}>
      <path d="M0 -110 C 8 -20 20 -8 110 0 C 20 8 8 20 0 110 C -8 20 -20 8 -110 0 C -20 -8 -8 -20 0 -110Z" fill={color} />
      <circle r={16} fill="#fff" />
    </svg>
  );
};
const Ring: React.FC<{ t: number; at: number; until: number; x: number; y: number; r: number; color?: string }> = ({ t, at, until, x, y, r, color = PINK2 }) => {
  const o = vis(t, at, until, 0.15, 0.25);
  if (o <= 0) return null;
  const p = eo(lin(t, at, at + 0.5));
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
      <circle cx={x} cy={y} r={r * (1.25 - 0.25 * p)} fill="none" stroke={color} strokeWidth={9} strokeDasharray={2 * Math.PI * r} strokeDashoffset={(1 - p) * 2 * Math.PI * r} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 12px ${color})` }} transform={`rotate(-90 ${x} ${y})`} />
    </svg>
  );
};
// floating pink pollen puffs (mimosa flowers) – the decorative living element
const Puffs: React.FC<{ t: number; n?: number; o?: number }> = ({ t, n = 9, o = 0.6 }) => (
  <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: o, pointerEvents: "none" }}>
    {Array.from({ length: n }, (_, i) => {
      const x = ((i * 263 + t * (14 + (i % 4) * 6)) % (W + 120)) - 60;
      const y = (i * 397) % H + Math.sin(t * 0.8 + i) * 40 - t * 18 * ((i % 3) + 1) % 300;
      const r = 5 + (i % 4) * 3;
      return <circle key={i} cx={x} cy={((y % H) + H) % H} r={r} fill={i % 3 ? PINK2 : "#fff"} opacity={0.55} style={{ filter: "blur(1.5px)" }} />;
    })}
  </svg>
);
const Shade: React.FC<{ k?: number }> = ({ k = 1 }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,${0.4 * k}) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 52%, rgba(0,0,0,${0.55 * k}) 100%)` }} />;
const Flash: React.FC<{ t: number; at: number; x?: number; y?: number; color?: string }> = ({ t, at, x = 540, y = 800, color = "255,240,200" }) => {
  const p = 1 - Math.abs(lin(t, at - 0.12, at + 0.3) * 2 - 1);
  if (p <= 0) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}px ${y}px, rgba(${color},${0.6 * p}), rgba(${color},0) 55%)`, mixBlendMode: "screen" }} />;
};

// punch zoom on key words
const PUNCH = () => [Wd(1, "mimosa"), Wd(2, "touch"), Wd(3, "blink"), Wd(3, "fainted"), Wd(4, "move"), Wd(6, "water"), Wd(8, "flop"), Wd(9, "dead"), Wd(10, "learns"), Wd(10, "weeks")];
const camZ = (t: number) => { let z = 1; for (const a of PUNCH()) { const d = t - a; if (d > -0.05 && d < 0.7) z += 0.045 * Math.exp(-d * 6) * Math.min(1, (d + 0.05) * 20); } return z; };

// ---------- the host ----------
const RIGHT: ArmTrack = [[0, "hip"], [0.25, "wave"], [1.6, "open"], [2.8, "present"], [5.0, "explain"], [6.0, "present"], [7.3, "point"], [8.4, "present"], [10.7, "open"], [14.4, "explain"],
  [17.4, "hip"], [18.4, "explain"], [20.6, "chin"], [22.4, "wave"], [23.9, "point"], [25.3, "open"], [27.7, "point"], [29.6, "open"], [30.7, "present"], [33.1, "point"], [36.5, "explain"],
  [40.0, "present"], [43.9, "open"], [45.2, "explain"], [47.7, "present"], [49.3, "explain"], [52.5, "point"], [54.3, "present"], [57.8, "explain"], [59.8, "open"], [61.8, "present"], [65.6, "wave"], [67.2, "down"]];
const LEFT: ArmTrack = [[0, "hip"], [1.6, "open"], [2.8, "hip"], [10.7, "open"], [12.2, "hip"], [18.4, "explain"], [20.6, "hip"], [22.4, "open"], [24.1, "hip"], [29.6, "open"], [30.7, "hip"],
  [43.9, "open"], [45.2, "hip"], [48.3, "open"], [49.3, "hip"], [61.0, "open"], [62.5, "hip"], [65.6, "open"]];
const MOODS: [number, Mood][] = [[0, "smile"], [0.25, "happy"], [1.0, "smile"], [10.7, "surprised"], [11.6, "smile"], [16.3, "happy"], [17.0, "smile"], [17.5, "surprised"], [18.3, "smile"],
  [22.4, "happy"], [23.0, "smile"], [29.6, "happy"], [30.4, "smile"], [43.9, "happy"], [44.6, "smile"], [48.4, "happy"], [49.2, "smile"], [53.2, "surprised"], [53.9, "smile"], [65.6, "happy"]];
const at = <V,>(t: number, keys: [number, V][]) => { let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++; return keys[i][1]; };
// host placement keys: [time, x(feet), y(feet), height]
type HP = [number, number, number, number];
const CORNER: [number, number, number] = [232, 2130, 880];
const HOST: HP[] = [[0, 540, 1960, 1320], [T.meet[0] - 0.05, 540, 1960, 1320], [T.meet[0] + 0.55, ...CORNER], [T.cta[0] - 0.1, ...CORNER], [T.cta[0] + 0.45, 540, 2040, 1240],
  [T.water[0] - 0.15, 540, 2040, 1240], [T.water[0] + 0.35, ...CORNER], [T.outro[1] - 0.6, ...CORNER], [T.outro[1] - 0.05, 232, 3200, 880]];
const hostAt = (t: number) => {
  let i = 0; while (i + 1 < HOST.length && t >= HOST[i + 1][0]) i++;
  const a = HOST[i], b = HOST[i + 1] ?? a;
  const k = b === a ? 0 : eio(lin(t, a[0], b[0]));
  return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, h: a[3] + (b[3] - a[3]) * k };
};
const Host: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.end[0]) return null;
  const { x, y, h } = hostAt(t);
  const enter = t < 0.4 ? (1 - eo(lin(t, 0, 0.4))) * 120 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${enter}px)`, filter: "drop-shadow(0 18px 30px rgba(0,0,0,.45))", zIndex: 40 }}>
      <RigFarmer x={x} y={y} h={h} t={t} talk={talkAt(t, VO.words)} mood={at(t, MOODS)} left={LEFT} right={RIGHT} />
    </div>
  );
};

// ---------- captions ----------
const HI = new Set(["mimosa", "shy", "touch", "folded", "blink", "eye", "fainted", "muscles", "nerves", "move", "like", "subscribe", "secret", "water", "joint", "cells", "balloons", "electric", "signal",
  "doors", "rushes", "flat", "flop", "dead", "bugs", "learns", "panic", "remembers", "weeks", "feels", "scared", "amazing", "coolest"]);
type Chunk = { words: VW[]; s: number; e: number };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: VW[] = [];
  VO.words.forEach((w, i) => {
    cur.push(w);
    const nx = VO.words[i + 1];
    const brk = !nx || nx.line !== w.line || cur.length >= 3 || (/[,.?!:]$/.test(w.w) && cur.length >= 1) || nx.s - w.e > 0.35;
    if (brk) { out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; }
  });
  return out.map((c, i) => ({ ...c, e: Math.min(out[i + 1]?.s ?? c.e + 0.6, c.e + 0.6) }));
})();
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((c) => t >= c.s - 0.05 && t < c.e);
  if (!c) return null;
  const top = t >= T.cta[0] + 0.25 && t < T.cta[1] ? 610 : t < T.intro[1] ? 300 : 1075;
  const p = back(lin(t, c.s - 0.05, c.s + 0.2));
  return (
    <div style={{ position: "absolute", left: 40, width: W - 80, top, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0px 20px", transform: `scale(${0.9 + 0.1 * p})`, opacity: clamp(p * 2), zIndex: 50 }}>
      {c.words.map((w, i) => {
        const o = t >= w.s - 0.03;
        const key = HI.has(norm(w.w));
        return <span key={i} style={{ fontFamily: CAP, fontWeight: 700, fontSize: 78, lineHeight: 1.12, color: key ? LEAF2 : "#fff", opacity: o ? 1 : 0.5, textTransform: "uppercase",
          WebkitTextStroke: "3px rgba(0,0,0,.85)", paintOrder: "stroke fill", textShadow: "0 4px 14px rgba(0,0,0,.8)", transform: `scale(${o && t < w.s + 0.15 ? 1.08 : 1})`, display: "inline-block" }}>{w.w.replace(/\.\.\.$/, "…")}</span>;
      })}
    </div>
  );
};

// ---------- watermark (channel rule) ----------
const WM_SPOTS = [
  { at: 0, x: W - 160, y: 60 }, { at: T.touch[0], x: 50, y: 60 }, { at: T.faint[0], x: W - 160, y: 60 }, { at: T.water[0], x: 50, y: 60 },
  { at: T.drops[0], x: W - 160, y: 60 }, { at: T.bugs[0], x: 50, y: 60 }, { at: T.learn[0], x: W - 160, y: H - 620 }, { at: T.outro[0], x: 50, y: 60 },
];
const WM_ON = 1.2, WM_OFF = T.end[0] - 0.3;
const spotAt = (t: number) => { let i = 0; for (let k = 0; k < WM_SPOTS.length; k++) if (t >= WM_SPOTS[k].at) i = k; return i; };
const Watermark: React.FC<{ t: number }> = ({ t }) => {
  if (t > WM_OFF + 0.4 || t < WM_ON || on(t, "cta", 0)) return null;
  const i = spotAt(t), s = WM_SPOTS[i], next = WM_SPOTS[i + 1];
  const fin = lin(t, Math.max(s.at, WM_ON), Math.max(s.at, WM_ON) + 0.6);
  const fout = Math.max(next ? lin(t, next.at - 0.4, next.at) : 0, lin(t, WM_OFF, WM_OFF + 0.4));
  const o = Math.min(fin, 1 - fout);
  if (o <= 0) return null;
  return <Img src={staticFile("brand/aoa-logo.png")} style={{ position: "absolute", left: s.x, top: s.y, width: 120, height: 120, opacity: 0.9 * o, zIndex: 60, transform: `scale(${0.9 + 0.1 * eo(fin)})`, filter: "drop-shadow(0 3px 10px rgba(0,0,0,.55))" }} />;
};
const TextMark: React.FC<{ t: number }> = ({ t }) => {
  if (t > WM_OFF + 0.4 || t < 1.6 || on(t, "cta", 0)) return null;
  const i = spotAt(t), s = WM_SPOTS[i], next = WM_SPOTS[i + 1];
  const end = next ? next.at : WM_OFF;
  const o = Math.min(lin(t, Math.max(s.at, 1.6) + 0.3, Math.max(s.at, 1.6) + 1.2), 1 - lin(t, end - 0.5, end));
  if (o <= 0) return null;
  const p = lin(t, s.at, end), fromLeft = s.x > W / 2;
  const x = fromLeft ? 470 + p * 60 : W - 50 - 560 - p * 60;
  const top = s.y < H / 2 ? H - 140 : 80;
  return (
    <div style={{ position: "absolute", left: x, top, width: 560, textAlign: fromLeft ? "left" : "right", fontFamily: CAP, fontWeight: 700, fontSize: 38, letterSpacing: 3, color: "#fff", opacity: 0.4 * o, zIndex: 60, textShadow: "0 2px 8px rgba(0,0,0,.65)" }}>
      Art<span style={{ fontWeight: 400, color: LEAF2 }}>of</span>Agriculture
    </div>
  );
};

// ---------- like / subscribe widgets ----------
const Thumb: React.FC<{ fill: string; size?: number }> = ({ fill, size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 6.59 7.59C6.22 7.95 6 8.45 6 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" fill={fill} /></svg>
);
const Bell: React.FC<{ rot: number; ring: number }> = ({ rot, ring }) => (
  <svg width="118" height="118" viewBox="0 0 120 120" style={{ transform: `rotate(${rot}deg)`, transformOrigin: "60px 20px" }}>
    <circle cx="60" cy="60" r="56" fill={CREAM} />
    <path d="M60 24 c-18 0 -28 14 -28 30 v18 l-8 10 h72 l-8 -10 v-18 c0 -16 -10 -30 -28 -30z" fill={DEEP} />
    <circle cx="60" cy="90" r="9" fill={DEEP} />
    {ring > 0 && [0, 1].map((i) => <path key={i} d={i ? "M92 34 q10 12 0 26" : "M28 34 q-10 12 0 26"} stroke={PINK} strokeWidth="6" fill="none" strokeLinecap="round" opacity={ring} />)}
  </svg>
);
const Cursor: React.FC<{ x: number; y: number; o: number; press: boolean }> = ({ x, y, o, press }) => (
  <svg width="130" height="150" viewBox="0 0 140 160" style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${press ? 0.88 : 1})`, zIndex: 70, filter: "drop-shadow(0 6px 12px rgba(0,0,0,.5))" }}>
    <path d="M40 10 c8 0 12 6 12 12 v46 l6 -4 c6 -4 14 -2 16 4 l2 4 c6 -4 14 -2 16 4 l2 4 c6 -3 14 0 15 6 l3 34 c1 20 -12 34 -32 34 h-14 c-14 0 -24 -6 -32 -18 l-24 -38 c-4 -6 -2 -12 4 -14 c5 -2 10 0 13 4 l9 12 v-84 c0 -6 4 -12 12 -12z" fill="#fff" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
  </svg>
);
// a row: LIKE · SUBSCRIBE · bell, with a tapping cursor. likeAt / subAt = tap moments.
const SubRow: React.FC<{ t: number; y: number; showAt: number; likeAt: number; subAt: number; scale?: number }> = ({ t, y, showAt, likeAt, subAt, scale = 1 }) => {
  const sh = back(lin(t, showAt, showAt + 0.45));
  if (sh <= 0) return null;
  const liked = t >= likeAt, subbed = t >= subAt;
  const pl = 1 - 0.1 * Math.sin(Math.PI * lin(t, likeAt - 0.08, likeAt + 0.14));
  const ps = 1 - 0.1 * Math.sin(Math.PI * lin(t, subAt - 0.08, subAt + 0.14));
  const bell = subbed ? Math.sin((t - subAt) * 26) * 20 * Math.exp(-(t - subAt) * 2.4) : 0;
  // cursor path: in → like → subscribe → out
  const LX = 260, SX = 600;
  const cIn = eo(lin(t, likeAt - 0.55, likeAt - 0.06)), cMove = eio(lin(t, likeAt + 0.15, subAt - 0.06)), cOut = lin(t, subAt + 0.4, subAt + 0.75);
  const cx = LX + (SX - LX) * cMove + (1 - cIn) * 300, cy = y + 70 + (1 - cIn) * 380 + cOut * 200;
  const burst = lin(t, likeAt, likeAt + 0.5);
  return (
    <>
      <div style={{ position: "absolute", left: 0, width: W, top: y, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, transform: `scale(${sh * scale})`, opacity: clamp(sh * 2), zIndex: 65 }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 14, background: liked ? "#1f6feb" : CREAM, padding: "16px 34px 18px 28px", borderRadius: 70, transform: `scale(${pl})`, boxShadow: "0 12px 36px rgba(0,0,0,.45)" }}>
          <Thumb fill={liked ? "#fff" : DEEP} />
          <span style={{ fontFamily: CAP, fontWeight: 700, fontSize: 56, color: liked ? "#fff" : DEEP }}>LIKE</span>
          {burst > 0 && burst < 1 && Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const r = 60 + burst * 90; return <div key={i} style={{ position: "absolute", left: 60 + Math.cos(a) * r, top: 46 + Math.sin(a) * r, width: 14, height: 14, borderRadius: 7, background: i % 2 ? PINK : LEAF2, opacity: 1 - burst }} />; })}
        </div>
        <div style={{ fontFamily: CAP, fontWeight: 700, fontSize: 56, letterSpacing: 1, color: subbed ? "#ddd" : "#fff", background: subbed ? "#5b5b5b" : RED, padding: "18px 40px 20px", borderRadius: 70, transform: `scale(${ps})`, boxShadow: "0 12px 36px rgba(0,0,0,.45)" }}>{subbed ? "SUBSCRIBED ✓" : "SUBSCRIBE"}</div>
        <Bell rot={bell} ring={subbed ? 1 - lin(t, subAt + 0.6, subAt + 1.3) : 0} />
      </div>
      {cIn > 0 && cOut < 1 && <Cursor x={cx} y={cy} o={1 - cOut} press={Math.abs(t - likeAt) < 0.1 || Math.abs(t - subAt) < 0.1} />}
    </>
  );
};

// ---------- E · no muscles, no nerves ----------
const MuscleIcon: React.FC = () => (
  <svg width="300" height="300" viewBox="0 0 300 300">
    <defs><linearGradient id="mus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8706a" /><stop offset="1" stopColor="#a8323a" /></linearGradient></defs>
    <path d="M30 150 C 60 150 80 95 150 95 C 220 95 240 150 270 150 C 240 150 220 205 150 205 C 80 205 60 150 30 150Z" fill="url(#mus)" stroke="#5a1418" strokeWidth="5" />
    {Array.from({ length: 9 }, (_, i) => { const y = 108 + i * 10.5; const sp = 1 - Math.abs(i - 4) / 6; return <path key={i} d={`M${150 - 110 * sp} ${150 + (y - 150) * 0.4} Q 150 ${y} ${150 + 110 * sp} ${150 + (y - 150) * 0.4}`} stroke="#ffd1cc" strokeOpacity={0.45} strokeWidth="2.5" fill="none" />; })}
    <path d="M6 150 h30 M264 150 h30" stroke="#f3e6d6" strokeWidth="12" strokeLinecap="round" />
  </svg>
);
const NeuronIcon: React.FC = () => (
  <svg width="300" height="300" viewBox="0 0 300 300">
    <defs><radialGradient id="som" cx="0.4" cy="0.35"><stop offset="0" stopColor="#fff2a8" /><stop offset="1" stopColor="#e3a321" /></radialGradient></defs>
    <g stroke="#e3a321" strokeWidth="7" fill="none" strokeLinecap="round">
      <path d="M95 120 L50 70 M50 70 L30 75 M50 70 L45 45" /><path d="M85 150 L30 160 M30 160 L15 145" /><path d="M100 175 L65 230 M65 230 L45 235" /><path d="M120 100 L120 45 M120 45 L105 30" />
    </g>
    <path d="M140 150 C 190 150 200 190 285 200" stroke="#e3a321" strokeWidth="8" fill="none" />
    {[0, 1, 2].map((i) => <rect key={i} x={170 + i * 36} y={160 + i * 11} width={28} height={16} rx={8} fill="#fff6d6" stroke="#c9861a" strokeWidth="3" transform={`rotate(${18 + i * 4} ${184 + i * 36} ${168 + i * 11})`} />)}
    <circle cx="110" cy="145" r="40" fill="url(#som)" stroke="#b47512" strokeWidth="5" />
    <circle cx="104" cy="140" r="13" fill="#b47512" />
  </svg>
);
const NoCard: React.FC<{ t: number; at: number; x: number; label: string; xAt: number; children: React.ReactNode }> = ({ t, at, x, label, xAt, children }) => {
  const p = back(lin(t, at, at + 0.45));
  const xp = lin(t, xAt, xAt + 0.22);
  return (
    <div style={{ position: "absolute", left: x, top: 330, width: 440, height: 520, borderRadius: 40, background: "rgba(13,26,15,.72)", border: `3px solid rgba(200,240,138,.5)`, boxShadow: "0 20px 50px rgba(0,0,0,.5)",
      transform: `scale(${p}) rotate(${(1 - p) * -8}deg)`, opacity: clamp(p * 2), display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 40, backdropFilter: "blur(6px)" }}>
      <div style={{ transform: `scale(${1 + Math.sin(t * 3) * 0.02})`, filter: xp > 0 ? `grayscale(${0.7 * xp})` : undefined }}>{children}</div>
      <div style={{ fontFamily: DISP, fontSize: 84, color: CREAM, marginTop: 20, letterSpacing: 3 }}>{label}</div>
      {xp > 0 && (
        <svg width="440" height="520" viewBox="0 0 440 520" style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M70 110 L370 410" stroke={RED} strokeWidth="34" strokeLinecap="round" strokeDasharray="425" strokeDashoffset={425 * (1 - eo(xp * 2))} />
          <path d="M370 110 L70 410" stroke={RED} strokeWidth="34" strokeLinecap="round" strokeDasharray="425" strokeDashoffset={425 * (1 - eo(xp * 2 - 1))} />
        </svg>
      )}
    </div>
  );
};

// ---------- H/I · the pulvinus diagram ----------
const J = { x: 300, y: 600 }; // pulvinus (joint) in diagram coords (= screen coords)
const LENS = { x: 720, y: 720, r: 255 };
const CELLS = (() => {
  const out: { x: number; y: number; r: number; i: number }[] = [];
  let i = 0;
  for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
    const x = LENS.x + col * 74 + (row % 2 ? 37 : 0), y = LENS.y + row * 64;
    if (Math.hypot(x - LENS.x, y - LENS.y) < LENS.r + 40) out.push({ x, y, r: 36 + ((i * 7) % 5), i: i++ });
  }
  return out;
})();
const Diagram: React.FC<{ t: number }> = ({ t }) => {
  const a0 = T.diagram[0];
  const grow = eo(lin(t, a0, a0 + 0.6));
  const jointAt = Wd(7, "joint"), cellsAt = Wd(7, "watery") - 0.2, balAt = Wd(7, "balloons");
  const touchAt = Wd(8, "touch"), sigA = Wd(8, "electric"), sigB = Wd(8, "plant") + 0.1, doorAt = Wd(8, "open"), outAt = Wd(8, "rushes") - 0.1, flatAt = Wd(8, "flat") - 0.3, flopAt = Wd(8, "flop") - 0.05;
  const lensP = back(lin(t, cellsAt - 0.3, cellsAt + 0.3));
  const wob = Math.sin((t - balAt) * 14) * 0.06 * Math.exp(-Math.max(0, t - balAt) * 3) * (t > balAt ? 1 : 0);
  const door = eo(lin(t, doorAt, doorAt + 0.5));
  const flat = eio(lin(t, flatAt, flatAt + 0.8));
  const flop = t < flopAt ? 0 : bounceOut(lin(t, flopAt, flopAt + 0.75));
  const fold = eio(lin(t, flopAt - 0.15, flopAt + 0.35));
  // petiole: from J towards upper right, rotates down on flop
  const ang = (-28 + 62 * flop) * (Math.PI / 180);
  const L = 470;
  const tip = { x: J.x + Math.cos(ang) * L, y: J.y + Math.sin(ang) * L };
  // signal: travels tip → J
  const sp = lin(t, sigA, sigB);
  const sig = { x: tip.x + (J.x - tip.x) * eio(sp), y: tip.y + (J.y - tip.y) * eio(sp) };
  const sigOn = t > sigA - 0.05 && t < sigB + 0.6;
  const touchP = lin(t, touchAt - 0.1, touchAt + 0.6);
  const jGlow = Math.max(vis(t, jointAt - 0.1, jointAt + 1.4, 0.15, 0.4), sigOn && sp >= 1 ? 1 - lin(t, sigB, sigB + 0.6) : 0);
  // leaflets along the rachis
  const leaflets = Array.from({ length: 13 }, (_, i) => {
    const d = 120 + i * 27;
    const px = J.x + Math.cos(ang) * d, py = J.y + Math.sin(ang) * d;
    const open = 78 - 66 * fold;
    return [1, -1].map((s) => {
      const a = ang * (180 / Math.PI) + s * open;
      return <ellipse key={`${i}${s}`} cx={0} cy={0} rx={34 - i * 0.6} ry={11} fill="url(#lf)" stroke="#3d7a1c" strokeWidth={2} transform={`translate(${px} ${py}) rotate(${a}) translate(34 0)`} />;
    });
  });
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={LEAF2} /><stop offset="1" stopColor="#5ea72e" /></linearGradient>
        <linearGradient id="stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6e2b2b" /><stop offset="0.5" stopColor="#a8504a" /><stop offset="1" stopColor="#6e2b2b" /></linearGradient>
        <radialGradient id="cellW" cx="0.38" cy="0.32"><stop offset="0" stopColor="#d9f6ff" /><stop offset="0.45" stopColor={WATER} /><stop offset="1" stopColor="#1f7fc4" /></radialGradient>
        <radialGradient id="cellE" cx="0.4" cy="0.35"><stop offset="0" stopColor="#e9f5d9" /><stop offset="1" stopColor="#9cc77d" /></radialGradient>
        <clipPath id="lensClip"><circle cx={LENS.x} cy={LENS.y} r={LENS.r} /></clipPath>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {/* magnifier */}
      {lensP > 0 && (
        <g opacity={clamp(lensP * 2)}>
          <path d={`M ${J.x + 40} ${J.y - 30} L ${LENS.x - LENS.r * 0.82} ${LENS.y - LENS.r * 0.58} M ${J.x + 40} ${J.y + 30} L ${LENS.x - LENS.r * 0.6} ${LENS.y + LENS.r * 0.8}`} stroke="rgba(255,255,255,.55)" strokeWidth={4} strokeDasharray="10 10" />
          <g transform={`translate(${LENS.x} ${LENS.y}) scale(${lensP}) translate(${-LENS.x} ${-LENS.y})`}>
            <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="#14301a" />
            <g clipPath="url(#lensClip)">
              {CELLS.map((c) => {
                const s = (1 + wob * Math.sin(c.i * 1.7)) * (1 - 0.42 * flat);
                const sy = 1 - 0.35 * flat * (0.6 + 0.4 * Math.sin(c.i * 2.3));
                const gap = door * 34;
                const circ = 2 * Math.PI * c.r;
                const sigHit = sigOn && sp >= 1 ? clamp(1 - Math.abs((t - sigB) * 900 - (c.x - LENS.x + LENS.r)) / 160) : 0;
                return (
                  <g key={c.i} transform={`translate(${c.x} ${c.y}) scale(${s} ${s * sy})`}>
                    <circle r={c.r} fill={flat > 0.5 ? "url(#cellE)" : "url(#cellW)"} opacity={1 - 0.25 * flat} />
                    <circle r={c.r} fill="none" stroke="#7fcf4a" strokeWidth={7} strokeDasharray={`${circ - gap} ${gap}`} strokeDashoffset={-(c.i * 37) % circ} />
                    <ellipse cx={-c.r * 0.35} cy={-c.r * 0.4} rx={c.r * 0.28} ry={c.r * 0.16} fill="#fff" opacity={0.7 * (1 - flat)} />
                    {sigHit > 0 && <circle r={c.r + 4} fill="#fff27a" opacity={0.55 * sigHit} />}
                  </g>
                );
              })}
              {/* water rushing out */}
              {t > outAt && CELLS.map((c) => {
                const q = lin(t, outAt + (c.i % 5) * 0.05, outAt + 1.1 + (c.i % 5) * 0.05);
                if (q <= 0 || q >= 1) return null;
                const dx = c.x - LENS.x, dy = c.y - LENS.y, d = Math.hypot(dx, dy) || 1;
                const r = 30 + q * 220;
                return <circle key={`w${c.i}`} cx={c.x + (dx / d) * r * 0.9} cy={c.y + (dy / d) * r * 0.9 + q * q * 60} r={9 * (1 - q * 0.5)} fill={WATER} opacity={1 - q} />;
              })}
            </g>
            <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="none" stroke={CREAM} strokeWidth={12} />
            <circle cx={LENS.x} cy={LENS.y} r={LENS.r + 10} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={6} />
          </g>
        </g>
      )}
      {/* main stem */}
      <g opacity={grow}>
        <path d={`M ${J.x - 70} 1080 C ${J.x - 40} 860 ${J.x - 10} 700 ${J.x - 6} ${J.y} C ${J.x - 2} 480 ${J.x - 40} 300 ${J.x - 20} 120`} stroke="url(#stem)" strokeWidth={34} fill="none" strokeLinecap="round" />
        {/* petiole + rachis */}
        <path d={`M ${J.x} ${J.y} L ${tip.x} ${tip.y}`} stroke="#8a3f3a" strokeWidth={14} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - grow)} />
        {grow > 0.5 && leaflets}
        {/* pulvinus */}
        <ellipse cx={J.x} cy={J.y} rx={34 * (1 - 0.25 * flat)} ry={26} fill="#c9e07a" stroke="#6f8a2a" strokeWidth={5} transform={`rotate(${ang * 57.3} ${J.x} ${J.y})`} />
        {jGlow > 0 && <circle cx={J.x} cy={J.y} r={58 + Math.sin(t * 9) * 5} fill="none" stroke={t > sigA ? "#ffe45c" : PINK2} strokeWidth={8} opacity={jGlow} filter="url(#glow)" />}
      </g>
      {/* touch ripple at the leaf tip */}
      {touchP > 0 && touchP < 1 && [0, 0.3].map((d, i) => { const q = clamp((touchP - d) / 0.7); return <circle key={i} cx={tip.x} cy={tip.y} r={20 + q * 90} fill="none" stroke="#fff" strokeWidth={6} opacity={1 - q} />; })}
      {/* electric signal */}
      {sigOn && sp > 0 && (
        <g filter="url(#glow)" opacity={1 - lin(t, sigB + 0.2, sigB + 0.6)}>
          <path d={`M ${tip.x} ${tip.y} ${Array.from({ length: 10 }, (_, i) => { const k = (i + 1) / 10 * eio(sp); const x = tip.x + (J.x - tip.x) * k, y = tip.y + (J.y - tip.y) * k; const j = (i % 2 ? 1 : -1) * 14 * Math.sin(t * 40 + i); return `L ${x + j} ${y - j}`; }).join(" ")}`} stroke="#fff27a" strokeWidth={6} fill="none" />
          <circle cx={sig.x} cy={sig.y} r={22} fill="#fffbd0" />
        </g>
      )}
    </svg>
  );
};

// ---------- K · the learning experiment ----------
const DROP_A = () => Wd(10, "dropped") - 0.25, DROP_B = () => Wd(10, "happens") + 0.3;
const Experiment: React.FC<{ t: number }> = ({ t }) => {
  const a0 = T.learn[0];
  const cardIn = back(lin(t, a0, a0 + 0.5));
  const da = DROP_A(), db = DROP_B();
  const per = (db - da) / 5;
  const ph = t > da && t < db ? ((t - da) / per) % 1 : 0;
  const lift = t > da && t < db ? (ph < 0.35 ? -150 * eo(ph / 0.35) : -150 * (1 - bounceOut((ph - 0.35) / 0.65))) : 0;
  const n = t < da ? 0 : Math.min(60, Math.round(60 * eio(lin(t, da, db))));
  const learnAt = Wd(10, "learns");
  const learned = t > learnAt - 0.1;
  const stP = back(lin(t, da + 0.1, da + 0.5));
  const calAt = Wd(10, "remembers") - 0.1;
  const cal = back(lin(t, calAt, calAt + 0.45));
  const days = Math.round(1 + 27 * eio(lin(t, calAt + 0.2, Wd(10, "weeks") + 0.3)));
  return (
    <>
      <div style={{ position: "absolute", left: 90, top: 290, width: 900, height: 560, borderRadius: 44, overflow: "hidden", transform: `translateY(${lift}px) scale(${cardIn}) rotate(${lift / 60}deg)`, opacity: clamp(cardIn * 2),
        boxShadow: "0 24px 60px rgba(0,0,0,.55)", outline: `6px solid ${CREAM}` }}>
        <Img src={staticFile(C("pot")!.file)} style={{ position: "absolute", left: -60, top: 0, width: 1020, height: 676, objectFit: "cover", filter: `contrast(1.05) saturate(1.1) ${lift < -10 ? "blur(2px)" : ""}` }} />
      </div>
      {/* drop counter */}
      {t > da - 0.1 && (
        <div style={{ position: "absolute", left: 60, top: 770, padding: "10px 28px 14px", borderRadius: 30, background: PINK, fontFamily: DISP, fontSize: 70, color: "#fff", transform: `scale(${back(lin(t, da - 0.1, da + 0.3)) * (1 + 0.08 * Math.sin(ph * Math.PI))}) rotate(-5deg)`, boxShadow: "0 10px 30px rgba(0,0,0,.4)", zIndex: 6 }}>
          DROP ×{n}
        </div>
      )}
      {/* the plant's reaction */}
      {stP > 0 && (
        <div style={{ position: "absolute", left: 0, width: W, top: 880, display: "flex", justifyContent: "center", transform: `scale(${stP})` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 36px 16px 22px", borderRadius: 60, background: learned ? "#2e8b3d" : "rgba(232,70,60,.92)", boxShadow: "0 12px 30px rgba(0,0,0,.4)", transform: `scale(${learned ? back(lin(t, learnAt - 0.1, learnAt + 0.3)) : 1})` }}>
            <svg width="70" height="70" viewBox="0 0 70 70">
              <path d="M35 66 V 30" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
              {[0, 1, 2].map((i) => { const y = 38 - i * 11; const a = learned ? 62 : 12 + Math.sin(t * 20) * (t < db ? 6 : 0); return [1, -1].map((s) => <ellipse key={`${i}${s}`} cx={0} cy={0} rx={13} ry={5} fill="#fff" transform={`translate(35 ${y}) rotate(${-90 + s * a}) translate(13 0)`} />); })}
            </svg>
            <span style={{ fontFamily: CAP, fontWeight: 700, fontSize: 54, color: "#fff" }}>{learned ? "STAYS OPEN" : "FOLDS"}</span>
          </div>
        </div>
      )}
      {/* calendar: remembers for weeks */}
      {cal > 0 && (
        <div style={{ position: "absolute", left: 700, top: 560, width: 300, height: 320, borderRadius: 30, background: CREAM, overflow: "hidden", transform: `scale(${cal}) rotate(-6deg)`, boxShadow: "0 20px 50px rgba(0,0,0,.5)", zIndex: 5 }}>
          <div style={{ height: 80, background: PINK, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: CAP, fontWeight: 700, fontSize: 40, color: "#fff", letterSpacing: 2 }}>REMEMBERS</div>
          <div style={{ textAlign: "center", fontFamily: DISP, fontSize: 150, color: DEEP, lineHeight: 1.15 }}>{days}</div>
          <div style={{ textAlign: "center", fontFamily: CAP, fontWeight: 600, fontSize: 36, color: "#4d5a4e", marginTop: -10 }}>DAYS</div>
        </div>
      )}
    </>
  );
};

// ---------- L · outro chips ----------
const Chip: React.FC<{ t: number; at: number; y: number; text: string; color: string; icon: React.ReactNode }> = ({ t, at, y, text, color, icon }) => {
  const p = back(lin(t, at - 0.05, at + 0.35));
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, width: W, top: y, display: "flex", justifyContent: "center", transform: `translateX(${(1 - eo(lin(t, at - 0.05, at + 0.3))) * 300}px) scale(${0.7 + 0.3 * p})`, opacity: clamp(p * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "12px 44px 16px 22px", borderRadius: 70, background: "rgba(13,26,15,.78)", border: `4px solid ${color}`, boxShadow: "0 14px 34px rgba(0,0,0,.45)" }}>
        <div style={{ width: 78, height: 78, borderRadius: 39, background: color, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
        <span style={{ fontFamily: DISP, fontSize: 88, color: CREAM, letterSpacing: 3 }}>{text}</span>
      </div>
    </div>
  );
};

// ---------- end card: only like + subscribe (no narration) ----------
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = T.end[0];
  if (t < a - 0.01) return null;
  const bg = eo(lin(t, a, a + 0.4));
  const lp = back(lin(t, a + 0.05, a + 0.55));
  return (
    <AbsoluteFill style={{ zIndex: 80 }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, rgba(30,60,30,.55), rgba(8,16,9,.94) 72%)`, opacity: bg }} />
      <Puffs t={t} n={12} o={0.5 * bg} />
      <Img src={staticFile("brand/aoa-logo.png")} style={{ position: "absolute", left: 540 - 200, top: 430, width: 400, height: 400, transform: `scale(${lp}) rotate(${(1 - lp) * -20}deg)`, filter: "drop-shadow(0 10px 30px rgba(0,0,0,.6))" }} />
      <SubRow t={t} y={960} showAt={a + 0.25} likeAt={a + 0.95} subAt={a + 1.45} scale={1.2} />
      <Sparkle t={t} at={a + 1.5} x={880} y={1000} size={0.6} color={PINK2} />
    </AbsoluteFill>
  );
};

// ---------- frame ----------
const Frame: React.FC<{ t: number }> = ({ t }) => {
  const z = camZ(t);
  return (
    <FootageTime.Provider value={t}>
      <AbsoluteFill style={{ background: DEEP }}>
        <AbsoluteFill style={{ transform: `scale(${z})` }}>
          {/* A · hello: same plant, soft focus behind the host */}
          <Layer t={t} id="intro">
            <AbsoluteFill style={{ filter: `blur(${16}px) brightness(1.05)` }}><M k="mim" at={0} until={T.intro[1]} from={0} rate={0.19} focus={[0.6, 0.45]} zoom={1.15} push={0.04} /></AbsoluteFill>
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(243,127,191,.25), rgba(143,209,79,.15) 60%, rgba(0,0,0,.25))" }} />
            <Puffs t={t} n={14} o={0.8} />
          </Layer>
          {/* B · meet Mimosa: from its pink flower to the leaf */}
          <Layer t={t} id="meet">
            <M k="mim" at={T.meet[0]} until={T.meet[1]} from={0.5} rate={0.37} focus={[0.86, 0.4]} pan={[-0.32, 0.1]} zoom={1.0} push={0.06} />
            <AbsoluteFill style={{ filter: `blur(${(1 - lin(t, T.meet[0], T.meet[0] + 0.45)) * 16}px)` }} />
            <Shade />
            <Big t={t} text="MIMOSA" at={Wd(1, "mimosa")} until={Wd(1, "people") + 0.2} y={360} size={190} color={CREAM} />
            <Big t={t} text="THE SHY PLANT" at={Wd(1, "shy")} until={T.meet[1] + 0.1} y={380} size={130} color={PINK2} rot={-3} />
            <Sparkle t={t} at={Wd(1, "shy") + 0.1} x={880} y={360} size={0.7} color={PINK2} />
          </Layer>
          {/* C · the touch (real time) */}
          <Layer t={t} id="touch" enter="zoom">
            <M k="mim" at={T.touch[0]} until={T.touch[1]} from={2.2} rate={1} focus={[0.56, 0.5]} zoom={1.08} push={0.1} />
            <Shade />
            <Ring t={t} at={Wd(2, "touch") - 0.05} until={Wd(2, "touch") + 0.9} x={650} y={930} r={90} color="#fff" />
          </Layer>
          {/* D1 · slow-motion replay */}
          <Layer t={t} id="replay" enter="whip" dir={-1}>
            <M k="mim" at={T.replay[0]} until={T.replay[1]} from={3.3} rate={0.5} focus={[0.5, 0.48]} zoom={1.22} push={0.12} />
            <AbsoluteFill style={{ background: "rgba(10,20,40,.12)" }} />
            <Shade />
            <div style={{ position: "absolute", left: 60, top: 250, padding: "8px 24px 10px", borderRadius: 16, background: "rgba(0,0,0,.55)", fontFamily: CAP, fontWeight: 700, fontSize: 40, color: "#fff", letterSpacing: 4, opacity: vis(t, T.replay[0] + 0.2, T.replay[1], 0.2, 0.2) }}>
              <span style={{ color: RED }}>●</span> SLOW-MO ×2
            </div>
            <Big t={t} text="< 1 SECOND" at={Wd(3, "blink")} until={T.replay[1] + 0.1} y={380} size={140} color={LEAF2} />
          </Layer>
          {/* D2 · second touch: the whole thing collapses */}
          <Layer t={t} id="faint" enter="iris" ix={720} iy={900}>
            <M k="mim" at={T.faint[0]} until={T.faint[1]} from={24.7} rate={1} focus={[0.6, 0.48]} zoom={1.06} push={0.1} />
            <Shade />
            <Big t={t} text="FAINTED!" at={Wd(3, "fainted")} until={T.faint[1] + 0.1} y={380} size={180} color={PINK2} rot={-4} stamp />
          </Layer>
          {/* E · no muscles, no nerves */}
          <Layer t={t} id="nerves" enter="up">
            <AbsoluteFill style={{ filter: "blur(14px) brightness(.5)" }}><M k="mim" at={T.nerves[0]} until={T.nerves[1]} from={31} rate={0.6} focus={[0.5, 0.5]} zoom={1.2} /></AbsoluteFill>
            <Puffs t={t} n={8} o={0.35} />
            <NoCard t={t} at={S(4) + 0.05} x={70} label="MUSCLES" xAt={Wd(4, "muscles") + 0.15}><MuscleIcon /></NoCard>
            <NoCard t={t} at={S(4) + 0.25} x={570} label="NERVES" xAt={Wd(4, "nerves") + 0.15}><NeuronIcon /></NoCard>
            <Big t={t} text="SO HOW?" at={Wd(4, "how")} until={T.nerves[1] + 0.1} y={160} size={140} color={LEAF2} />
          </Layer>
          {/* F · host asks for like + subscribe */}
          <Layer t={t} id="cta" enter="fade">
            <AbsoluteFill style={{ filter: "blur(18px) brightness(.85)" }}><M k="mim" at={T.cta[0]} until={T.cta[1]} from={33} rate={0.4} focus={[0.7, 0.4]} zoom={1.2} /></AbsoluteFill>
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(243,127,191,.35), rgba(13,26,15,.3) 55%, rgba(13,26,15,.6))" }} />
            <Puffs t={t} n={14} o={0.7} />
            <SubRow t={t} y={330} showAt={Wd(5, "enjoyed") - 0.1} likeAt={Wd(5, "like") + 0.05} subAt={Wd(5, "subscribe") + 0.15} />
          </Layer>
          {/* G · the secret is water */}
          <Layer t={t} id="water" enter="whip">
            <M k="drop" at={T.water[0]} until={T.water[1]} from={2} rate={0.6} focus={[0.4, 0.5]} zoom={1.1} push={0.12} />
            <Shade />
            <Big t={t} text="WATER!" at={Wd(6, "water")} until={T.water[1] + 0.1} y={420} size={210} color={WATER} />
            <Sparkle t={t} at={Wd(6, "water") + 0.05} x={820} y={440} size={0.8} color="#bff0ff" />
            <Flash t={t} at={Wd(6, "water")} x={540} y={520} color="180,230,255" />
          </Layer>
          {/* H/I · inside the joint */}
          <Layer t={t} id="diagram" enter="iris" ix={540} iy={700}>
            <AbsoluteFill style={{ filter: "blur(16px) brightness(.38) saturate(1.2)" }}><M k="leaf" at={T.diagram[0]} until={T.diagram[1]} zoom={1.3} push={0.06} /></AbsoluteFill>
            <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, rgba(20,48,26,0), rgba(8,16,9,.7) 80%)" }} />
            <Diagram t={t} />
            <Big t={t} text="PULVINUS" at={Wd(7, "joint")} until={Wd(7, "full") + 0.6} y={170} size={120} color={LEAF2} />
            <Big t={t} text="ELECTRIC SIGNAL" at={Wd(8, "electric")} until={Wd(8, "plant") + 0.4} y={170} size={110} color="#fff27a" />
            <Big t={t} text="WATER OUT" at={Wd(8, "rushes")} until={Wd(8, "flat") + 0.2} y={170} size={120} color={WATER} />
            <Big t={t} text="FLOP!" at={Wd(8, "flop")} until={T.diagram[1] + 0.1} y={160} size={170} color={PINK2} rot={-4} stamp />
          </Layer>
          {/* I2 · the real leaf drops */}
          <Layer t={t} id="drops" enter="zoom">
            <M k="mim" at={T.drops[0]} until={T.drops[1]} from={25.6} rate={0.8} focus={[0.62, 0.5]} zoom={1.1} push={0.08} />
            <Shade />
          </Layer>
          {/* J · play dead */}
          <Layer t={t} id="dead" enter="whip" dir={-1}>
            <M k="mim" at={T.dead[0]} until={T.dead[1]} from={30} rate={0.7} focus={[0.5, 0.48]} zoom={1.15} push={0.06} />
            <AbsoluteFill style={{ filter: "none", background: `rgba(60,50,40,${0.35 * eo(lin(t, Wd(9, "play"), Wd(9, "dead") + 0.3))})`, mixBlendMode: "multiply" }} />
            <Shade />
            <Big t={t} text="PLAY DEAD" at={Wd(9, "dead")} until={T.dead[1] + 0.1} y={400} size={170} color={CREAM} rot={-6} stamp />
          </Layer>
          <Layer t={t} id="bugs" enter="zoom">
            <M k="cater" at={T.bugs[0]} until={T.bugs[1]} from={0.6} rate={1} focus={[0.5, 0.45]} zoom={1.05} push={0.1} />
            <Shade />
            <Big t={t} text="BUGS" at={Wd(9, "bugs")} until={T.bugs[1] + 0.1} y={380} size={190} color={LEAF2} />
          </Layer>
          <Layer t={t} id="hopper" enter="whip">
            <M k="hopper" at={T.hopper[0]} until={T.hopper[1]} from={4} rate={0.8} focus={[0.55, 0.45]} zoom={1.05} push={0.08} />
            <Shade />
          </Layer>
          {/* K · it learns */}
          <Layer t={t} id="learn" enter="up">
            <AbsoluteFill style={{ filter: "blur(16px) brightness(.55)" }}><M k="mim" at={T.learn[0]} until={T.learn[1]} from={10} rate={0.5} focus={[0.5, 0.5]} zoom={1.2} /></AbsoluteFill>
            <Puffs t={t} n={10} o={0.4} />
            <Experiment t={t} />
            <Big t={t} text="IT LEARNS!" at={Wd(10, "learns")} until={Wd(10, "remembers") - 0.15} y={130} size={130} color={LEAF2} />
          </Layer>
          {/* L · outro */}
          <Layer t={t} id="outro" enter="iris" ix={540} iy={800}>
            <M k="handflower" at={T.outro[0]} until={T.outro[1]} focus={[0.5, 0.36]} zoom={1.05} push={0.1} />
            <Shade k={0.9} />
            <Puffs t={t} n={10} o={0.6} />
            <Chip t={t} at={Wd(11, "feels")} y={240} text="FEELS" color={LEAF} icon={<svg width="46" height="46" viewBox="0 0 24 24"><path d="M9 11V4.5a1.5 1.5 0 013 0V10m0-1.5a1.5 1.5 0 013 0V11m0-1a1.5 1.5 0 013 0v5a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L3.5 14a1.5 1.5 0 012.5-1.6L9 15" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>} />
            <Chip t={t} at={Wd(11, "scared")} y={400} text="GETS SCARED" color={PINK} icon={<svg width="46" height="46" viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#fff" /></svg>} />
            <Chip t={t} at={Wd(11, "remembers")} y={560} text="REMEMBERS" color="#6fb7ff" icon={<svg width="46" height="46" viewBox="0 0 24 24"><path d="M9 3a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 001 5 3 3 0 004 3h1V3zm6 0a3 3 0 013 3 3 3 0 012 5 3 3 0 01-1 5 3 3 0 01-4 3h-1V3z" fill="#fff" /></svg>} />
            <Sparkle t={t} at={Wd(11, "amazing")} x={860} y={300} size={0.8} color={PINK2} />
          </Layer>
        </AbsoluteFill>
        <Flash t={t} at={T.touch[0] + 0.02} />
        <Flash t={t} at={T.faint[0] + 0.02} x={720} y={900} />
        <Flash t={t} at={T.drops[0] + 0.02} />
        <Host t={t} />
        <Captions t={t} />
        <Watermark t={t} />
        <TextMark t={t} />
        <EndCard t={t} />
      </AbsoluteFill>
    </FootageTime.Provider>
  );
};

const V27Video: React.FC<{ times?: number[]; silent?: boolean }> = ({ times, silent }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = times ? times[f] ?? 0 : f / fps;
  return (
    <>
      {!times && !silent && <Audio src={staticFile("v27/mix.wav")} />}
      <Frame t={t} />
    </>
  );
};

export const LOOK = [
  0.7, S(1) + 0.3, Wd(1, "shy") + 0.4, Wd(2, "touch") + 0.1, Wd(3, "blink") + 0.3, Wd(3, "fainted") + 0.3, Wd(4, "muscles") + 0.3, Wd(4, "how") + 0.4,
  Wd(5, "like") + 0.3, Wd(5, "next") + 0.2, Wd(6, "water") + 0.4, Wd(7, "joint") + 0.4, Wd(7, "balloons") + 0.3, Wd(8, "signal") + 0.4, Wd(8, "doors") + 0.2,
  Wd(8, "rushes") + 0.4, Wd(8, "flop") + 0.5, Wd(8, "drops") + 0.2, Wd(9, "dead") + 0.4, Wd(9, "bugs") + 0.4, Wd(9, "another") + 0.2,
  Wd(10, "again", 1) + 0.1, Wd(10, "learns") + 0.4, Wd(10, "weeks") + 0.3, Wd(11, "remembers") + 0.4, END0 + 0.4, END - 0.3,
].map((x) => +x.toFixed(2));
export const V27: React.FC = () => (
  <>
    <Composition id="V27-Mimosa" component={V27Video} durationInFrames={Math.round(END * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="V27-Mimosa-Silent" component={V27Video} durationInFrames={Math.round(END * FPS)} fps={FPS} width={W} height={H} defaultProps={{ silent: true }} />
    <Composition id="V27-Mimosa-Look" component={V27Video} durationInFrames={LOOK.length} fps={FPS} width={W} height={H} defaultProps={{ times: LOOK }} />
  </>
);

// thumbnail helper: the host alone on a transparent background
const ThumbHost: React.FC<{ mood: Mood; r: string; l: string; t: number }> = ({ mood, r, l, t }) => (
  <AbsoluteFill><RigFarmer x={400} y={1460} h={1400} t={t} talk={mood === "surprised" ? 0 : 0.6} mood={mood} left={[[0, l as never]]} right={[[0, r as never]]} /></AbsoluteFill>
);
export const V27Thumb: React.FC = () => (
  <Composition id="V27-ThumbHost" component={ThumbHost} durationInFrames={1} fps={FPS} width={800} height={1480} defaultProps={{ mood: "surprised" as Mood, r: "open", l: "open", t: 0.3 }} />
);
