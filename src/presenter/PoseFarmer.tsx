// «باغبون کوچولو» from the user's own painted poses (public/presenter/*.png, made in GPT Image from the model sheet).
// The poses have eyes but no mouth: the mouth (lip-sync / smile / laugh / O) and blinks are drawn here, in each image's
// own pixel space, from the face boxes in poses.json. Anchor = feet bottom, head centre x.
import React from "react";
import { Img, staticFile } from "remotion";
import P from "./poses.json";

export type Pose = "idle" | "wave" | "point" | "presentR" | "presentL" | "open" | "chin";
export type Mood = "smile" | "happy" | "surprised";
type Face = { head: number[]; eyes: number[][]; size: number[] };
const F = P as unknown as Record<string, Face>;

const INK = "#2A1A12", MOUTH = "#7E2520", TONGUE = "#E07A6E", SKIN = "#FBFAF6";

export const Mouth: React.FC<{ f: Face; talk: number; mood: Mood; blink: number }> = ({ f, talk, mood, blink }) => {
  const [e1, e2] = f.eyes;
  const sep = Math.hypot(e2[0] - e1[0], e2[1] - e1[1]);
  const ang = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]);
  const deg = (ang * 180) / Math.PI;
  const mx = (e1[0] + e2[0]) / 2 - Math.sin(ang) * sep * 0.5, my = (e1[1] + e2[1]) / 2 + Math.cos(ang) * sep * 0.5;
  const sw = sep * 0.055, w = sep * 0.3;
  const m = Math.max(0, Math.min(1, talk));
  let mouth: React.ReactNode;
  if (mood === "surprised") {
    mouth = <ellipse cx={0} cy={sep * 0.05} rx={sep * 0.11} ry={sep * 0.15} fill={MOUTH} stroke={INK} strokeWidth={sw} />;
  } else if (mood === "happy" || m > 0.08) {
    const o = mood === "happy" ? Math.max(0.75, m) : m;
    const ww = w * (0.85 + o * 0.25), dd = sep * (0.07 + o * 0.3);
    mouth = (
      <g>
        <path d={`M${-ww} 0 Q 0 ${sep * 0.05} ${ww} 0 Q ${ww * 0.75} ${dd} 0 ${dd} Q ${-ww * 0.75} ${dd} ${-ww} 0 Z`} fill={MOUTH} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <ellipse cx={sep * 0.01} cy={dd * 0.72} rx={ww * 0.45} ry={dd * 0.2} fill={TONGUE} />
      </g>
    );
  } else {
    mouth = <path d={`M${-w} ${-sep * 0.03} Q 0 ${sep * 0.17} ${w} ${-sep * 0.03}`} stroke={INK} strokeWidth={sw * 1.05} fill="none" strokeLinecap="round" />;
  }
  // blink / happy eyes: paint over the painted eyes, draw lids
  const lids = (blink > 0.5 || mood === "happy") && f.eyes.map((e, i) => (
    <g key={i} transform={`translate(${e[0]} ${e[1]}) rotate(${deg})`}>
      <ellipse cx={0} cy={0} rx={e[3] * 0.85} ry={e[2] * 0.85} fill={SKIN} />
      {mood === "happy"
        ? <path d={`M${-e[3] * 0.6} ${e[2] * 0.2} Q 0 ${-e[2] * 0.55} ${e[3] * 0.6} ${e[2] * 0.2}`} stroke={INK} strokeWidth={sw} fill="none" strokeLinecap="round" />
        : <path d={`M${-e[3] * 0.6} 0 Q 0 ${e[2] * 0.3} ${e[3] * 0.6} 0`} stroke={INK} strokeWidth={sw} fill="none" strokeLinecap="round" />}
    </g>
  ));
  return (
    <g>
      {lids}
      <g transform={`translate(${mx} ${my}) rotate(${deg})`}>{mouth}</g>
    </g>
  );
};

/** Draws the presenter with feet at (x, y) in the parent's pixel space, `h` px tall. */
export const PoseFarmer: React.FC<{
  pose: Pose; prev?: Pose; mix?: number; x: number; y: number; h: number; t: number; talk?: number; mood?: Mood; flip?: boolean;
}> = ({ pose, prev, mix = 1, x, y, h, t, talk = 0, mood = "smile" }) => {
  const bp = (t % 3.6) / 3.6;
  const blink = bp > 0.955 ? 1 : 0;
  const breathe = 1 + Math.sin(t * 2.2) * 0.008;
  const sway = Math.sin(t * 1.1) * 1.2 + talk * 1.5 * Math.sin(t * 9);
  const bounce = -Math.abs(Math.sin(t * 7)) * h * 0.006 * Math.min(1, talk * 2);
  const layer = (name: Pose, op: number) => {
    const f = F[name];
    const s = h / f.size[1];
    const cx = (f.head[0] + f.head[2]) / 2;
    const pop = 0.965 + 0.035 * Math.min(1, op * 1.2);
    return (
      <div key={name} style={{ position: "absolute", left: x - cx * s, top: y - h, width: f.size[0] * s, height: h, opacity: op,
        transformOrigin: `${cx * s}px ${h}px`, transform: `translateY(${bounce}px) rotate(${sway}deg) scale(${pop}, ${pop * breathe})` }}>
        <Img src={staticFile(`presenter/${name}.png`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        <svg viewBox={`0 0 ${f.size[0]} ${f.size[1]}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          <Mouth f={f} talk={talk} mood={mood} blink={blink} />
        </svg>
      </div>
    );
  };
  return (
    <>
      {prev && prev !== pose && mix < 1 && layer(prev, 1 - mix)}
      {layer(pose, prev && prev !== pose ? mix : 1)}
    </>
  );
};

export const talkAt = (t: number, words: { w: string; s: number; e: number }[]) => {
  for (const w of words) {
    if (t >= w.s - 0.03 && t <= w.e + 0.03) {
      const env = Math.min(1, (t - w.s + 0.03) / 0.06, (w.e + 0.03 - t) / 0.06);
      const syl = Math.max(2, Math.round(w.w.length / 2));
      const ph = ((t - w.s) / Math.max(0.05, w.e - w.s)) * syl;
      return env * (0.35 + 0.65 * Math.abs(Math.sin(ph * Math.PI)));
    }
  }
  return 0;
};
