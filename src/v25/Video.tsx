// v25 · Art of Agriculture — YouTube Short: "Humic Acid", EN, 9:16.
// NFP footage (Coverr / Mixkit / Pixabay / Unsplash, src/v25/footage.json) + the user's own clips and images
// (uploads/v25 → public/v25/footage/user) + gold/soil motion graphics. All times come from the narration (src/v25/vo.json, Sarah).
// Channel rules: big keywords only, moving logo watermark + faint text mark, user's cover as first frames, short end hold.
import React from "react";
import { AbsoluteFill, Audio, Composition, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FootageTime, Media, type Manifest } from "../footage/footage";
import manJson from "./footage.json";
import voJson from "./vo.json";

const MAN = manJson as unknown as Manifest;
type VW = { w: string; s: number; e: number; line: number };
const VO = voJson as unknown as { total: number; segs: { n: number; start: number; end: number }[]; words: VW[] };
const W = 1080, H = 1920, FPS = 30;
const GOLD = "#f4c430", GOLD2 = "#ffd866", CREAM = "#fbf6e8", RED = "#e8463c", SOIL = "#17110b";
const DISP = "Anton25", CAP = "Oswald25";
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const S = (n: number) => VO.segs.find((s) => s.n === n)!.start;
const Wd = (n: number, word: string, k = 0) => VO.words.filter((w) => w.line === n && norm(w.w) === norm(word))[k]?.s ?? S(n);
const LAST = VO.words[VO.words.length - 1].e;
const END = +(LAST + 2.4).toFixed(2);

// ---------- fonts ----------
const fh = delayRender("v25 fonts");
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
const vis = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => Math.min(lin(t, a, a + fi), 1 - lin(t, b - fo, b));
const C = (k: string) => MAN.clips[k];
const shadow = "0 5px 22px rgba(0,0,0,.75), 0 2px 4px rgba(0,0,0,.7)";

type MP = { k: string; at: number; until: number; focus?: [number, number]; pan?: [number, number]; zoom?: number; push?: number; from?: number; rate?: number };
const M: React.FC<MP & { w?: number; h?: number }> = ({ k, at, until, focus, pan, zoom = 1.04, push, from = 0, rate = 1, w = W, h = H }) => (
  <Media clip={C(k)} name={k} t0={at} len={until - at} w={w} h={h} focus={focus ?? C(k)?.focus} pan={pan} zoom={zoom} push={push} from={from} rate={rate} grade="clean" />
);

// ---------- scene timeline ----------
const T = {
  cover: [0, S(1) + 0.55],
  plant: [S(1) - 0.05, Wd(1, "even")],
  water: [Wd(1, "even") - 0.05, S(2) - 0.1],
  hands: [S(2) - 0.15, S(3) - 0.1],
  decomp: [S(3) - 0.15, S(4) - 0.15],
  stack: [S(4) - 0.2, Wd(4, "available") - 0.05],
  nutr: [Wd(4, "available") - 0.1, S(5) - 0.1],
  roots: [S(5) - 0.15, Wd(5, "increase") - 0.1],
  life: [Wd(5, "increase") - 0.15, S(6) - 0.1],
  forms: [S(6) - 0.15, S(7) - 0.1],
  green: [S(7) - 0.15, Wd(7, "so") - 0.05],
  spray: [Wd(7, "so") - 0.1, S(8) - 0.1],
  npk: [S(8) - 0.15, S(9) - 0.1],
  split: [S(9) - 0.15, Wd(9, "better") - 0.05],
  grow: [Wd(9, "better") - 0.1, S(10) - 0.1],
  rain: [S(10) - 0.15, S(11) - 0.15],
  end: [S(11) - 0.2, END],
} as const;
type K = keyof typeof T;

/** a scene layer: fades / expands in; the outgoing one may shrink into a corner (channel transition style) */
const Layer: React.FC<{ t: number; id: K; enter?: "fade" | "expand" | "slideUp" | "slideLeft"; from?: [number, number]; shrinkTo?: [number, number]; children: React.ReactNode }> = ({ t, id, enter = "fade", from = [1, 0], shrinkTo, children }) => {
  const [a, b] = T[id];
  const nextStart = b; // the next scene starts ~0.1 s before this one ends
  if (t < a - 0.02 || t > b + (shrinkTo ? 0.7 : 0.3)) return null;
  const p = eio(lin(t, a, a + 0.5));
  let style: React.CSSProperties = {};
  if (enter === "fade") style = { opacity: a <= 0 ? 1 : lin(t, a, a + 0.3) };
  if (enter === "expand") {
    const s = 0.3 + 0.7 * p, cx = from[0] * W, cy = from[1] * H;
    style = { transform: `translate(${(cx - W / 2) * (1 - p)}px, ${(cy - H / 2) * (1 - p)}px) scale(${s})`, borderRadius: 60 * (1 - p), overflow: "hidden", boxShadow: `0 20px 60px rgba(0,0,0,${0.6 * (1 - p)})` };
  }
  if (enter === "slideUp") style = { transform: `translateY(${(1 - p) * H}px)` };
  if (enter === "slideLeft") style = { transform: `translateX(${(1 - p) * W}px)` };
  if (shrinkTo && t > nextStart - 0.1) {
    const q = eio(lin(t, nextStart - 0.1, nextStart + 0.5));
    const s = 1 - 0.72 * q, cx = shrinkTo[0] * W, cy = shrinkTo[1] * H;
    style = { transform: `translate(${(cx - W / 2) * q}px, ${(cy - H / 2) * q}px) scale(${s})`, borderRadius: 50 * q, overflow: "hidden", opacity: 1 - lin(t, nextStart + 0.35, nextStart + 0.6),
      boxShadow: `0 20px 60px rgba(0,0,0,${0.55 * q})`, outline: `${8 * q}px solid ${GOLD}` };
  }
  const z = shrinkTo && t > nextStart - 0.1 ? 50 : 1;
  return <AbsoluteFill style={{ ...style, zIndex: z }}>{children}</AbsoluteFill>;
};

// ---------- kinetic type ----------
const Big: React.FC<{ t: number; text: string; at: number; until: number; y: number; size?: number; color?: string; plate?: boolean }> = ({ t, text, at, until, y, size = 150, color = CREAM, plate }) => {
  if (t < at - 0.1 || t > until + 0.1) return null;
  const p = eo(lin(t, at, at + 0.3));
  const out = lin(t, until - 0.2, until);
  return (
    <div style={{ position: "absolute", left: 30, width: W - 60, top: y, display: "flex", justifyContent: "center", opacity: p * (1 - out),
      transform: `translateY(${(1 - p) * 60 - (t - at) * 6 - out * 20}px) scale(${0.8 + 0.2 * back(lin(t, at, at + 0.45))})`, filter: `blur(${(1 - p) * 10 + out * 6}px)` }}>
      <div style={{ fontFamily: DISP, fontSize: size, lineHeight: 1.05, letterSpacing: 2, textAlign: "center", color: plate ? SOIL : color, textShadow: plate ? "none" : shadow,
        background: plate ? color : "none", padding: plate ? "6px 34px 12px" : 0, borderRadius: 22, boxShadow: plate ? "0 10px 30px rgba(0,0,0,.45)" : "none" }}>{text}</div>
    </div>
  );
};

const Ring: React.FC<{ t: number; at: number; until: number; x: number; y: number; r: number; label?: string; ly?: number }> = ({ t, at, until, x, y, r, label, ly }) => {
  const o = vis(t, at, until, 0.15, 0.25);
  if (o <= 0) return null;
  const d = eo(lin(t, at, at + 0.5)), L = 2 * Math.PI * r;
  const pulse = 1 + 0.04 * Math.sin((t - at) * 7);
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o }}>
        <circle cx={x} cy={y} r={r * pulse} fill="none" stroke={GOLD} strokeWidth={10} strokeDasharray={L} strokeDashoffset={L * (1 - d)} transform={`rotate(-90 ${x} ${y})`} style={{ filter: "drop-shadow(0 0 12px rgba(244,196,48,.8))" }} />
      </svg>
      {label && <div style={{ position: "absolute", left: x - 300, width: 600, top: ly ?? y - r - 120, display: "flex", justifyContent: "center", opacity: o }}>
        <div style={{ fontFamily: DISP, fontSize: 72, color: SOIL, background: GOLD, padding: "2px 30px 8px", borderRadius: 18, transform: `scale(${back(lin(t, at, at + 0.4))})`, boxShadow: "0 8px 24px rgba(0,0,0,.5)" }}>{label}</div>
      </div>}
    </>
  );
};

/** star glint at a key word */
const Sparkle: React.FC<{ t: number; at: number; x: number; y: number; size?: number }> = ({ t, at, x, y, size = 1 }) => {
  const d = t - at;
  if (d < 0 || d > 1.1) return null;
  const g = Math.sin(Math.PI * clamp(d / 1.1));
  const star = (cx: number, cy: number, r: number, k: number, rot: number) => (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${k})`}>
      <path d={`M0 ${-r} C ${r * 0.08} ${-r * 0.08} ${r * 0.08} ${-r * 0.08} ${r} 0 C ${r * 0.08} ${r * 0.08} ${r * 0.08} ${r * 0.08} 0 ${r} C ${-r * 0.08} ${r * 0.08} ${-r * 0.08} ${r * 0.08} ${-r} 0 C ${-r * 0.08} ${-r * 0.08} ${-r * 0.08} ${-r * 0.08} 0 ${-r} Z`} fill="#fff" />
    </g>
  );
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
      <defs><radialGradient id={`sg${Math.round(at * 100)}`}><stop offset="0" stopColor="#fff6d8" stopOpacity=".95" /><stop offset=".35" stopColor={GOLD2} stopOpacity=".45" /><stop offset="1" stopColor={GOLD2} stopOpacity="0" /></radialGradient></defs>
      <circle cx={x} cy={y} r={170 * size * g} fill={`url(#sg${Math.round(at * 100)})`} />
      {[0, 45].map((a) => <rect key={a} x={x - 420 * size * g} y={y - 2} width={840 * size * g} height={4} fill="#fff" opacity={0.55 * g} transform={`rotate(${a + d * 30} ${x} ${y})`} />)}
      {star(x, y, 110 * size, g, d * 90)}
      {star(x + 150 * size, y - 90 * size, 40 * size, Math.sin(Math.PI * clamp((d - 0.25) / 0.6)), -d * 120)}
    </svg>
  );
};

/** floating soil particles / light motes */
const Motes: React.FC<{ t: number }> = ({ t }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - lin(t, T.end[0], T.end[0] + 0.5) }}>
    {Array.from({ length: 26 }).map((_, i) => {
      const x = ((i * 211 + t * (14 + (i % 5) * 6)) % (W + 40)) - 20;
      const y = H - (((i * 389) + t * (30 + (i % 4) * 12)) % (H + 40));
      return <circle key={i} cx={x} cy={y} r={2 + (i % 4) * 1.5} fill={i % 3 ? "#fff3cf" : GOLD2} opacity={0.25 + 0.3 * Math.sin(t * 2 + i * 1.7)} style={{ filter: "blur(1px)" }} />;
    })}
  </svg>
);

/** punch-zoom on key words */
const PUNCH = () => [Wd(1, "struggle"), Wd(2, "humic"), Wd(3, "decomposition"), Wd(6, "three"), Wd(8, "not"), Wd(10, "healthy")];
const camZ = (t: number) => { let z = 1; for (const a of PUNCH()) { const d = t - a; if (d > -0.05 && d < 0.7) z += 0.045 * Math.exp(-d * 6) * Math.min(1, (d + 0.05) * 20); } return z; };

const fp = (t: number, nx: number, ny: number) => {
  const c = C("u_forms")!; const p = eio(lin(t, T.forms[0], T.forms[1]));
  const z = 1 + 0.05 * p, s = Math.max(W / c.w, H / c.h) * z, vw = c.w * s, vh = c.h * s;
  return { x: (W - vw) / 2 + nx * vw, y: (H - vh) / 2 + ny * vh };
};
// ---------- subscribe end card ----------
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = T.end[0];
  if (t < a) return null;
  const bg = eo(lin(t, a, a + 0.5));
  const lp = back(lin(t, a + 0.1, a + 0.7));
  const l1 = eo(lin(t, Wd(11, "enjoy") - 0.1, Wd(11, "enjoy") + 0.3));
  const l2 = back(lin(t, Wd(11, "follow") - 0.05, Wd(11, "follow") + 0.4));
  const l3 = eo(lin(t, Wd(11, "art") - 0.1, Wd(11, "art") + 0.3));
  const btn = back(lin(t, Wd(11, "art"), Wd(11, "art") + 0.45));
  const click = Wd(11, "channel") + 0.15;
  const press = 1 - 0.08 * Math.sin(Math.PI * lin(t, click - 0.08, click + 0.12));
  const subbed = t >= click + 0.05;
  const hand = lin(t, click - 0.7, click - 0.05), handOut = lin(t, click + 0.45, click + 0.8);
  const bell = subbed ? Math.sin((t - click) * 26) * 18 * Math.exp(-(t - click) * 2.5) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, rgba(23,17,11,.25), rgba(23,17,11,.86) 72%)`, opacity: bg }} />
      <Img src={staticFile("brand/aoa-logo.png")} style={{ position: "absolute", left: 540 - 210, top: 250, width: 420, height: 420, transform: `scale(${lp}) rotate(${(1 - lp) * -20}deg)`, filter: "drop-shadow(0 10px 30px rgba(0,0,0,.6))" }} />
      <div style={{ position: "absolute", left: 0, width: W, top: 730, textAlign: "center", fontFamily: CAP, fontWeight: 600, fontSize: 62, color: CREAM, textShadow: shadow, opacity: l1, transform: `translateY(${(1 - l1) * 30}px)` }}>Enjoy this kind of content?</div>
      <div style={{ position: "absolute", left: 0, width: W, top: 820, textAlign: "center", fontFamily: DISP, fontSize: 120, color: GOLD2, letterSpacing: 6, textShadow: shadow, transform: `scale(${l2})`, opacity: clamp(l2) }}>FOLLOW</div>
      <div style={{ position: "absolute", left: 0, width: W, top: 975, textAlign: "center", fontFamily: DISP, fontSize: 92, color: CREAM, textShadow: shadow, opacity: l3, transform: `translateY(${(1 - l3) * 30}px)` }}>@ArtofAgriculture</div>
      {/* subscribe button + bell */}
      <div style={{ position: "absolute", left: 0, width: W, top: 1135, display: "flex", justifyContent: "center", alignItems: "center", gap: 34, transform: `scale(${btn})`, opacity: clamp(btn * 2) }}>
        <div style={{ fontFamily: CAP, fontWeight: 700, fontSize: 64, letterSpacing: 2, color: subbed ? "#ddd" : "#fff", background: subbed ? "#5b5b5b" : RED, padding: "18px 60px 22px", borderRadius: 70, transform: `scale(${press})`, boxShadow: "0 12px 36px rgba(0,0,0,.5)" }}>{subbed ? "SUBSCRIBED ✓" : "SUBSCRIBE"}</div>
        <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: `rotate(${bell}deg)`, transformOrigin: "60px 20px" }}>
          <circle cx="60" cy="60" r="56" fill={CREAM} />
          <path d="M60 24 c-18 0 -28 14 -28 30 v18 l-8 10 h72 l-8 -10 v-18 c0 -16 -10 -30 -28 -30z" fill={SOIL} />
          <circle cx="60" cy="90" r="9" fill={SOIL} />
          {subbed && [0, 1].map((i) => <path key={i} d={i ? "M92 34 q10 12 0 26" : "M28 34 q-10 12 0 26"} stroke={GOLD} strokeWidth="6" fill="none" strokeLinecap="round" opacity={1 - lin(t, click + 0.6, click + 1.2)} />)}
        </svg>
      </div>
      {/* hand cursor that taps the button */}
      {hand > 0 && handOut < 1 && (
        <svg width="140" height="160" viewBox="0 0 140 160" style={{ position: "absolute", left: 600 + (1 - eo(hand)) * 260, top: 1190 + (1 - eo(hand)) * 300 + (subbed ? 0 : 0), opacity: 1 - handOut, transform: `scale(${t > click - 0.08 && t < click + 0.12 ? 0.9 : 1})` }}>
          <path d="M40 10 c8 0 12 6 12 12 v46 l6 -4 c6 -4 14 -2 16 4 l2 4 c6 -4 14 -2 16 4 l2 4 c6 -3 14 0 15 6 l3 34 c1 20 -12 34 -32 34 h-14 c-14 0 -24 -6 -32 -18 l-24 -38 c-4 -6 -2 -12 4 -14 c5 -2 10 0 13 4 l9 12 v-84 c0 -6 4 -12 12 -12z" fill="#fff" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
        </svg>
      )}
    </AbsoluteFill>
  );
};

// ---------- captions (word-by-word, chunks of ≤ 4 words) ----------
const HI = new Set(["humic", "acid", "soil", "soils", "structure", "moisture", "nutrients", "root", "biological", "liquid", "powder", "granules", "npk", "healthy", "follow", "replacement", "struggle", "decomposition", "organic", "alongside", "growth"]);
type Chunk = { words: VW[]; s: number; e: number };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: VW[] = [];
  VO.words.forEach((w, i) => {
    cur.push(w);
    const nx = VO.words[i + 1];
    const brk = !nx || nx.line !== w.line || cur.length >= 4 || /[,.?!:]$/.test(w.w) && cur.length >= 2;
    if (brk) { out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; }
  });
  return out.map((c, i) => ({ ...c, e: Math.min(out[i + 1]?.s ?? c.e + 0.6, c.e + 0.6) }));
})();
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((c) => t >= c.s - 0.05 && t < c.e);
  if (!c) return null;
  const top = t >= T.forms[0] + 0.2 && t < T.forms[1] ? 300 : 1480;
  const p = back(lin(t, c.s - 0.05, c.s + 0.2));
  return (
    <div style={{ position: "absolute", left: 50, width: W - 100, top, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 20px", transform: `scale(${0.9 + 0.1 * p})`, opacity: clamp(p * 2) }}>
      {c.words.map((w, i) => {
        const on = t >= w.s - 0.03;
        const key = HI.has(norm(w.w));
        return <span key={i} style={{ fontFamily: CAP, fontWeight: 700, fontSize: 76, lineHeight: 1.15, color: key ? GOLD2 : "#fff", opacity: on ? 1 : 0.55,
          WebkitTextStroke: "3px rgba(0,0,0,.85)", paintOrder: "stroke fill", textShadow: "0 4px 14px rgba(0,0,0,.8)", transform: `scale(${on && t < w.s + 0.15 ? 1.08 : 1})`, display: "inline-block" }}>{w.w}</span>;
      })}
    </div>
  );
};

// ---------- watermark (channel rule) ----------
const WM_SPOTS = [
  { at: 0, x: W - 160, y: 60 }, { at: T.hands[0], x: 50, y: 60 }, { at: T.stack[0], x: W - 160, y: 60 }, { at: T.roots[0], x: 50, y: 60 },
  { at: T.forms[0], x: W - 160, y: 60 }, { at: T.green[0], x: 50, y: H - 600 }, { at: T.npk[0], x: W - 160, y: H - 600 }, { at: T.rain[0], x: 50, y: 60 },
];
const WM_OFF = T.end[0] - 0.3;
const spotAt = (t: number) => { let i = 0; for (let k = 0; k < WM_SPOTS.length; k++) if (t >= WM_SPOTS[k].at) i = k; return i; };
const Watermark: React.FC<{ t: number }> = ({ t }) => {
  if (t > WM_OFF + 0.4 || t < T.cover[1] + 0.3) return null;
  const i = spotAt(t), s = WM_SPOTS[i], next = WM_SPOTS[i + 1];
  const fin = i === 0 ? lin(t, T.cover[1] + 0.3, T.cover[1] + 0.9) : lin(t, s.at, s.at + 0.6);
  const fout = Math.max(next ? lin(t, next.at - 0.4, next.at) : 0, lin(t, WM_OFF, WM_OFF + 0.4));
  const o = Math.min(fin, 1 - fout);
  if (o <= 0) return null;
  return <Img src={staticFile("brand/aoa-logo.png")} style={{ position: "absolute", left: s.x, top: s.y, width: 120, height: 120, opacity: 0.9 * o, zIndex: 60, transform: `scale(${0.9 + 0.1 * eo(fin)})`, filter: "drop-shadow(0 3px 10px rgba(0,0,0,.55))" }} />;
};
const TextMark: React.FC<{ t: number }> = ({ t }) => {
  if (t > WM_OFF + 0.4 || t < 1.6) return null;
  const i = spotAt(t), s = WM_SPOTS[i], next = WM_SPOTS[i + 1];
  const end = next ? next.at : WM_OFF;
  const o = Math.min(lin(t, Math.max(s.at, 1.6) + 0.3, Math.max(s.at, 1.6) + 1.2), 1 - lin(t, end - 0.5, end));
  if (o <= 0) return null;
  const top = s.y < H / 2, p = lin(t, s.at, end), fromLeft = s.x > W / 2;
  const x = fromLeft ? 50 + p * 380 : W - 50 - 560 - p * 380;
  return (
    <div style={{ position: "absolute", left: x, top: top ? H - 200 : 80, width: 560, textAlign: fromLeft ? "left" : "right", fontFamily: CAP, fontWeight: 700, fontSize: 38, letterSpacing: 3, color: "#fff", opacity: 0.4 * o, zIndex: 60, textShadow: "0 2px 8px rgba(0,0,0,.65)" }}>
      Art<span style={{ fontWeight: 400, color: GOLD2 }}>of</span>Agriculture
    </div>
  );
};

const Shade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.42) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 62%, rgba(0,0,0,.6) 100%)" }} />;
const Panel: React.FC<{ t: number; at: number; y: number; h: number; on: boolean; label: string; children: React.ReactNode }> = ({ t, at, y, h, on, label, children }) => {
  const p = eio(lin(t, at, at + 0.5));
  return (
    <div style={{ position: "absolute", left: 50, top: y, width: W - 100, height: h, borderRadius: 40, overflow: "hidden", transform: `translateX(${(1 - p) * W}px) scale(${on ? 1.02 : 0.97})`, opacity: p,
      outline: on ? `8px solid ${GOLD}` : "3px solid rgba(255,255,255,.35)", boxShadow: "0 18px 50px rgba(0,0,0,.55)", filter: on ? "none" : "brightness(.6) saturate(.8)" }}>
      {children}
      <div style={{ position: "absolute", left: 30, top: 26, fontFamily: DISP, fontSize: 66, color: SOIL, background: on ? GOLD : CREAM, padding: "0 26px 6px", borderRadius: 16 }}>{label}</div>
    </div>
  );
};

// ---------- frame ----------
const Frame: React.FC<{ t: number; preview: boolean; noCaps?: boolean }> = ({ t, preview, noCaps }) => {
  const z = camZ(t);
  const panelH = 480, PW = W - 100;
  const pA = Wd(4, "structure") - 0.1, pB = Wd(4, "moisture") - 0.1, pC = Wd(4, "nutrients") - 0.1;
  const act = t >= pC ? 2 : t >= pB ? 1 : t >= pA ? 0 : -1;
  const sx = T.split[0];
  const sp = eio(lin(t, sx, sx + 0.5));
  return (
    <FootageTime.Provider value={t}>
      <AbsoluteFill style={{ background: SOIL }}>
        <AbsoluteFill style={{ transform: `scale(${z})` }}>
          {/* 1 · hook: the user's struggling plant (used once) */}
          <Layer t={t} id="plant" shrinkTo={[0.2, 0.18]}><M k="u_clip1" at={T.plant[0]} until={T.plant[1]} rate={0.6} focus={[0.5, 0.45]} push={0.1} /><Shade /></Layer>
          <Layer t={t} id="water"><M k="s01a" at={T.water[0]} until={T.water[1]} focus={[0.35, 0.5]} push={0.12} /><Shade /></Layer>
          <Layer t={t} id="hands" enter="expand" from={[0.8, 0.8]}><M k="s02a" at={T.hands[0]} until={T.hands[1]} focus={[0.55, 0.5]} push={0.1} /><AbsoluteFill style={{ background: "rgba(0,0,0,.25)" }} /></Layer>
          {/* decomposition: split top / bottom */}
          <Layer t={t} id="decomp">
            <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H / 2, overflow: "hidden", transform: `translateY(${(1 - eio(lin(t, T.decomp[0], T.decomp[0] + 0.5))) * -H / 2}px)` }}><M k="s03b" at={T.decomp[0]} until={T.decomp[1]} w={W} h={H / 2} focus={[0.6, 0.5]} push={0.12} /></div>
            <div style={{ position: "absolute", left: 0, top: H / 2, width: W, height: H / 2, overflow: "hidden", transform: `translateY(${(1 - eio(lin(t, T.decomp[0] + 0.15, T.decomp[0] + 0.65))) * H / 2}px)` }}><M k="s03a" at={T.decomp[0]} until={T.decomp[1]} w={W} h={H / 2} focus={[0.4, 0.5]} push={0.1} /></div>
            <div style={{ position: "absolute", left: 0, top: H / 2 - 5, width: W, height: 10, background: GOLD, transform: `scaleX(${eio(lin(t, T.decomp[0] + 0.4, T.decomp[0] + 0.9))})`, boxShadow: "0 0 20px rgba(244,196,48,.8)" }} />
          </Layer>
          {/* three benefits: stacked panels */}
          <Layer t={t} id="stack" shrinkTo={[0.8, 0.75]}>
            <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, #2a2016, ${SOIL})` }} />
            <Panel t={t} at={T.stack[0]} y={150} h={panelH} on={act === 0} label="STRUCTURE"><M k="s05b" at={T.stack[0]} until={T.stack[1]} w={PW} h={panelH} push={0.08} /></Panel>
            <Panel t={t} at={Wd(4, "helping") - 0.3} y={150 + panelH + 40} h={panelH} on={act === 1} label="MOISTURE"><M k="s04a" at={Wd(4, "helping") - 0.3} until={T.stack[1]} w={PW} h={panelH} push={0.08} /></Panel>
            <Panel t={t} at={Wd(4, "and") - 0.3} y={150 + 2 * (panelH + 40)} h={panelH} on={act === 2} label="NUTRIENTS"><M k="u_clip2" at={Wd(4, "and") - 0.3} until={T.stack[1]} w={PW} h={panelH} focus={[0.5, 0.65]} from={2} push={0.05} /></Panel>
          </Layer>
          <Layer t={t} id="nutr"><M k="u_nutr" at={T.nutr[0]} until={T.nutr[1]} focus={[0.5, 0.72]} zoom={1.3} push={0.15} /></Layer>
          {/* roots */}
          <Layer t={t} id="roots" enter="slideUp"><M k="s05a" at={T.roots[0]} until={T.roots[1]} push={0.12} /><Shade /></Layer>
          <Layer t={t} id="life" enter="expand" from={[0.2, 0.2]}><M k="u_clip3" at={T.life[0]} until={T.life[1]} focus={[0.5, 0.62]} zoom={1.12} push={0.08} /><Shade /></Layer>
          {/* three forms: the user's image */}
          <Layer t={t} id="forms"><M k="u_forms" at={T.forms[0]} until={T.forms[1]} zoom={1.0} push={0.05} /><Shade /></Layer>
          {/* application */}
          <Layer t={t} id="green" enter="slideLeft"><M k="s07c" at={T.green[0]} until={T.green[1]} focus={[0.45, 0.5]} push={0.1} /><Shade /></Layer>
          <Layer t={t} id="spray"><M k="s07b" at={T.spray[0]} until={T.spray[1]} focus={[0.5, 0.5]} push={0.1} /><AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,.1) 40%, rgba(0,0,0,.5) 100%)" }} /></Layer>
          {/* not a replacement */}
          <Layer t={t} id="npk"><div style={{ position: "absolute", inset: 0, transform: `translateX(${t > Wd(8, "not") && t < Wd(8, "not") + 0.35 ? Math.sin(t * 90) * 10 : 0}px)` }}><M k="s08a" at={T.npk[0]} until={T.npk[1]} push={0.12} /></div><AbsoluteFill style={{ background: "rgba(0,0,0,.35)" }} /></Layer>
          {/* work together: split left / right */}
          <Layer t={t} id="split">
            <div style={{ position: "absolute", left: 0, top: 0, width: W / 2, height: H, overflow: "hidden", transform: `translateX(${(1 - sp) * -W / 2}px)` }}><M k="s09c" at={T.split[0]} until={T.split[1]} w={W / 2} h={H} focus={[0.3, 0.5]} push={0.08} /></div>
            <div style={{ position: "absolute", left: W / 2, top: 0, width: W / 2, height: H, overflow: "hidden", transform: `translateX(${(1 - sp) * W / 2}px)` }}><M k="u_flow" at={T.split[0]} until={T.split[1]} w={W / 2} h={H} focus={[0.5, 0.55]} push={0.08} /></div>
            <div style={{ position: "absolute", left: W / 2 - 5, top: 0, width: 10, height: H, background: GOLD, transform: `scaleY(${eio(lin(t, sx + 0.3, sx + 0.8))})` }} />
            <Shade />
          </Layer>
          <Layer t={t} id="grow" enter="expand" from={[0.5, 0.5]}><M k="s09b" at={T.grow[0]} until={T.grow[1]} from={1} push={0.06} /></Layer>
          <Layer t={t} id="rain"><M k="s10a" at={T.rain[0]} until={T.rain[1]} push={0.12} /><Shade /></Layer>
          <Layer t={t} id="end"><M k="s10b" at={T.end[0]} until={T.end[1]} push={0.08} /></Layer>
          {/* cover (user's thumbnail) first, then it shrinks into the corner */}
          <Layer t={t} id="cover" shrinkTo={[0.82, 0.16]}><M k="u_cover" at={0} until={T.cover[1]} zoom={1.0} push={0.06} /></Layer>
        </AbsoluteFill>

        <Motes t={t} />
        {/* ---------- words ---------- */}
        <Big t={t} text="STRUGGLING?" at={Wd(1, "struggle")} until={T.plant[1] - 0.05} y={260} size={150} color={GOLD2} />
        <Big t={t} text="ENOUGH WATER ✔" at={Wd(1, "water")} until={T.water[1]} y={230} size={110} />
        <Big t={t} text="+ FERTILIZER ✔" at={Wd(1, "fertilizer")} until={T.water[1]} y={370} size={110} />
        <Big t={t} text="HUMIC" at={Wd(2, "humic")} until={T.hands[1]} y={560} size={260} color={GOLD2} />
        <Big t={t} text="ACID" at={Wd(2, "acid")} until={T.hands[1]} y={830} size={260} />
        <Big t={t} text="ORGANIC" at={Wd(3, "organic")} until={Wd(3, "decomposition") - 0.1} y={H / 2 - 110} size={130} plate color={CREAM} />
        <Big t={t} text="DECOMPOSITION" at={Wd(3, "decomposition")} until={Wd(3, "plant") - 0.05} y={H / 2 - 100} size={110} plate color={GOLD} />
        <Big t={t} text="PLANTS + ANIMALS" at={Wd(3, "plant")} until={T.decomp[1]} y={H / 2 - 100} size={104} plate color={GOLD} />
        <Big t={t} text="AVAILABLE" at={Wd(4, "available") + 0.1} until={T.nutr[1]} y={230} size={140} color={GOLD2} />
        <Ring t={t} at={Wd(4, "available") + 0.3} until={T.nutr[1]} x={330} y={1000} r={70} />
        <Ring t={t} at={Wd(4, "to") + 0.1} until={T.nutr[1]} x={760} y={1180} r={70} />
        <Big t={t} text="ROOTS" at={Wd(5, "root")} until={T.roots[1]} y={220} size={210} color={GOLD2} />
        <Big t={t} text="LIFE IN THE SOIL" at={Wd(5, "biological")} until={T.life[1]} y={240} size={120} />
        <Big t={t} text="3 FORMS" at={Wd(6, "three")} until={T.forms[1]} y={110} size={170} color={GOLD2} />
        <Ring t={t} at={Wd(6, "liquid") - 0.05} until={T.forms[1]} {...fp(t, 0.255, 0.54)} r={200} label="LIQUID" ly={fp(t, 0.255, 0.54).y - 330} />
        <Ring t={t} at={Wd(6, "powder") - 0.05} until={T.forms[1]} {...fp(t, 0.72, 0.54)} r={210} label="POWDER" ly={fp(t, 0.72, 0.54).y - 340} />
        <Ring t={t} at={Wd(6, "granules") - 0.05} until={T.forms[1]} {...fp(t, 0.47, 0.83)} r={250} label="GRANULES" ly={fp(t, 0.47, 0.83).y - 380} />
        <Big t={t} text="APPLICATION" at={Wd(7, "application")} until={T.green[1]} y={250} size={140} color={GOLD2} />
        <Big t={t} text="THE RIGHT AMOUNT" at={Wd(7, "right")} until={T.spray[1]} y={200} size={110} color={GOLD2} />
        <Big t={t} text="CONCENTRATION" at={Wd(7, "concentration")} until={T.spray[1]} y={360} size={86} plate color={GOLD} />
        <Big t={t} text="PLANT TYPE" at={Wd(7, "plant")} until={T.spray[1]} y={490} size={86} plate color={CREAM} />
        <Big t={t} text="SOIL" at={Wd(7, "soil")} until={T.spray[1]} y={620} size={86} plate color={CREAM} />
        <NoNPK t={t} />
        <Big t={t} text="NPK" at={T.split[0] + 0.3} until={T.split[1]} y={260} size={110} plate color={CREAM} />
        <Big t={t} text="HUMIC" at={T.split[0] + 0.5} until={T.split[1]} y={420} size={110} plate color={GOLD} />
        <Big t={t} text="WORK TOGETHER" at={Wd(9, "alongside")} until={T.split[1]} y={1080} size={120} color={GOLD2} />
        <Big t={t} text="GROWTH" at={Wd(9, "growth")} until={T.grow[1]} y={260} size={200} color={GOLD2} />
        <Big t={t} text="HEALTHY SOIL" at={Wd(10, "healthy", 1)} until={T.rain[1]} y={230} size={140} color={GOLD2} />
        <Big t={t} text="= HEALTHY PLANTS" at={Wd(10, "soil")} until={T.rain[1]} y={400} size={110} />
        <Sparkle t={t} at={Wd(2, "acid") + 0.2} x={860} y={640} />
        <Sparkle t={t} at={Wd(10, "soil") + 0.25} x={880} y={300} size={1.1} />
        <Leak t={t} at={T.forms[0]} />
        <Leak t={t} at={T.rain[0]} />
        <EndCard t={t} />
        {!noCaps && <Captions t={t} />}
        <Watermark t={t} />
        <TextMark t={t} />
        {!preview && <Audio src={staticFile("v25/mix.wav")} />}
      </AbsoluteFill>
    </FootageTime.Provider>
  );
};

/** NPK with a red strike + NOT A REPLACEMENT */
const NoNPK: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.npk;
  const o = vis(t, a + 0.2, b, 0.3, 0.25);
  if (o <= 0) return null;
  const strike = eio(lin(t, Wd(8, "not"), Wd(8, "not") + 0.35));
  const np = back(lin(t, a + 0.2, a + 0.7));
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 380, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", fontFamily: DISP, fontSize: 240, color: SOIL, background: CREAM, padding: "0 60px 16px", borderRadius: 34, transform: `scale(${np})`, boxShadow: "0 16px 40px rgba(0,0,0,.5)" }}>
          NPK
          <div style={{ position: "absolute", left: -30, right: -30, top: "50%", height: 26, background: RED, borderRadius: 13, transform: `rotate(-14deg) scaleX(${strike})`, transformOrigin: "left center", boxShadow: "0 4px 14px rgba(0,0,0,.4)" }} />
        </div>
      </div>
      <Big t={t} text="NOT A" at={Wd(8, "not")} until={b} y={820} size={150} />
      <Big t={t} text="REPLACEMENT" at={Wd(8, "replacement")} until={b} y={990} size={150} color={RED} />
    </div>
  );
};

const Leak: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const p = 1 - Math.abs(lin(t, at - 0.35, at + 0.35) * 2 - 1);
  if (p <= 0) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 80% 20%, rgba(255,214,120,${0.55 * p}), rgba(255,180,60,0) 60%)`, mixBlendMode: "screen" }} />;
};

const V25Video: React.FC<{ times?: number[]; silent?: boolean; noCaps?: boolean }> = ({ times, silent, noCaps }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <Frame t={times ? times[f] ?? 0 : f / fps} preview={!!times || !!silent} noCaps={noCaps} />;
};

export const LOOK = [
  0.6, T.cover[1] - 0.2, Wd(1, "struggle") + 0.5, Wd(1, "fertilizer") + 0.5, Wd(2, "acid") + 0.5, Wd(3, "organic") + 0.4, Wd(3, "plant") + 0.6,
  Wd(4, "structure") + 0.4, Wd(4, "nutrients") + 0.4, Wd(4, "to") + 0.5, Wd(5, "root") + 0.5, Wd(5, "activity") + 0.3,
  Wd(6, "three") + 0.4, Wd(6, "liquid") + 0.4, Wd(6, "powder") + 0.4, Wd(6, "granules") + 0.5, Wd(7, "application") + 0.3, Wd(7, "soil") + 0.3,
  Wd(8, "replacement") + 0.4, Wd(9, "alongside") + 0.4, Wd(9, "growth") + 0.3, Wd(10, "soil") + 0.4, Wd(11, "follow") + 0.4, Wd(11, "channel") + 0.6, END - 0.2,
].map((x) => +x.toFixed(2));
export const V25: React.FC = () => (
  <>
    <Composition id="V25-Humic" component={V25Video} durationInFrames={Math.round(END * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="V25-Humic-Silent" component={V25Video} durationInFrames={Math.round(END * FPS)} fps={FPS} width={W} height={H} defaultProps={{ silent: true }} />
    <Composition id="V25-Humic-FA-Silent" component={V25Video} durationInFrames={Math.round(END * FPS)} fps={FPS} width={W} height={H} defaultProps={{ silent: true, noCaps: true }} />
    <Composition id="V25-Humic-Look" component={V25Video} durationInFrames={LOOK.length} fps={FPS} width={W} height={H} defaultProps={{ times: LOOK }} />
  </>
);
