// «باغبون کوچولو» cut-out rig: the user's armless body (public/presenter/rig/body.png) + their painted hands (hand1..6),
// with the arms drawn here as two-bone IK tubes in the same brown/ink look, so gestures move smoothly instead of popping.
// Coordinates are body-image pixels (794 × 1468). Feet anchor = (BX, BH).
import React from "react";
import { Img, staticFile } from "remotion";
import { Mouth, Mood } from "./PoseFarmer";

const BW = 794, BH = 1468;
const FACE = { head: [169, 240, 647, 608], eyes: [[305.2, 414.2, 50, 45], [515.9, 405.8, 51, 45]], size: [BW, BH] };
const SLEEVE: Record<1 | -1, [number, number]> = { [-1]: [196, 752], [1]: [630, 752] };
const UPPER = 145, FORE = 135;
const ARM_FILL = "#7A4022", ARM_DARK = "#5E2F16", INK = "#140B07";

// hand images: size, wrist anchor (px), natural direction of the fingers (deg; 0 = up, 90 = right)
type HandId = "open" | "fist" | "point" | "palmR" | "palmL";
const HANDS: Record<HandId, { f: string; w: number; h: number; ax: number; ay: number; dir: number }> = {
  open: { f: "hand1", w: 371, h: 377, ax: 203, ay: 290, dir: 0 },
  fist: { f: "hand2", w: 288, h: 312, ax: 105, ay: 218, dir: 0 },
  point: { f: "hand3", w: 230, h: 364, ax: 95, ay: 272, dir: 0 },
  palmR: { f: "hand4", w: 387, h: 201, ax: 102, ay: 138, dir: 90 },
  palmL: { f: "hand6", w: 386, h: 238, ax: 284, ay: 172, dir: -90 },
};
const HAND_SCALE = 0.52;

// a gesture for the viewer-right arm (side +1); x is mirrored for the other arm.
// w = wrist offset from the sleeve opening, a = finger direction (deg, 0 = up, 90 = right), bend = elbow side (+1 out, -1 down/in)
export type Gesture = "down" | "hip" | "wave" | "point" | "present" | "open" | "explain" | "chin";
type G = { w: [number, number]; hand: HandId; a: number; bend: number };
const GEST: Record<Gesture, G> = {
  down: { w: [33, 250], hand: "fist", a: 180, bend: 1 },
  hip: { w: [14, 205], hand: "fist", a: -100, bend: 1 },
  wave: { w: [91, -208], hand: "open", a: 10, bend: -1 },
  point: { w: [58, -158], hand: "point", a: 0, bend: -1 },
  present: { w: [208, -50], hand: "palmR", a: 80, bend: -1 },
  open: { w: [175, -141], hand: "open", a: 35, bend: -1 },
  explain: { w: [145, 8], hand: "palmR", a: 65, bend: -1 },
  chin: { w: [-175, -50], hand: "fist", a: -20, bend: 1 },
};

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// smooth with a small overshoot, like a real arm settling
const settle = (x: number) => { if (x <= 0) return 0; if (x >= 1) return 1; const e = ease(Math.min(1, x * 1.15)); return e + Math.sin(Math.min(1, x) * Math.PI) * 0.06; };

export type ArmTrack = [number, Gesture][];
const sample = (t: number, tr: ArmTrack, side: 1 | -1, dur = 0.45) => {
  let i = 0; while (i + 1 < tr.length && t >= tr[i + 1][0]) i++;
  const cur = GEST[tr[i][1]], prev = i > 0 ? GEST[tr[i - 1][1]] : cur;
  const k = i > 0 ? (t - tr[i][0]) / dur : 1;
  const e = settle(k);
  const wx = lerp(prev.w[0], cur.w[0], e), wy = lerp(prev.w[1], cur.w[1], e);
  let da = cur.a - prev.a; if (da > 180) da -= 360; if (da < -180) da += 360;
  const a = prev.a + da * ease(k);
  const bend = lerp(prev.bend, cur.bend, ease(k));
  // hand image swaps quickly around the middle of the move
  const mixHand = Math.max(0, Math.min(1, (k - 0.35) / 0.25));
  return { w: [wx * side, wy] as [number, number], a: a * side, bend, hand: cur.hand, prevHand: prev.hand, mixHand, gest: tr[i][1], k };
};

const ik = (s: [number, number], w: [number, number], side: 1 | -1, bend: number) => {
  let dx = w[0] - s[0], dy = w[1] - s[1];
  let d = Math.hypot(dx, dy);
  const max = (UPPER + FORE) * 0.995;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  d = Math.max(d, Math.abs(UPPER - FORE) + 1);
  const wr: [number, number] = [s[0] + dx, s[1] + dy];
  const ca = Math.max(-1, Math.min(1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d)));
  const ang = Math.atan2(dy, dx) - side * bend * Math.acos(ca);
  const el: [number, number] = [s[0] + Math.cos(ang) * UPPER, s[1] + Math.sin(ang) * UPPER];
  return { el, wr };
};

const HandImg: React.FC<{ id: HandId; x: number; y: number; deg: number; flip: boolean; op: number }> = ({ id, x, y, deg, flip, op }) => {
  const h = HANDS[id];
  const rot = deg + (flip ? h.dir : -h.dir);
  return (
    <div style={{ position: "absolute", left: x - h.ax * HAND_SCALE, top: y - h.ay * HAND_SCALE, width: h.w * HAND_SCALE, height: h.h * HAND_SCALE, opacity: op,
      transformOrigin: `${h.ax * HAND_SCALE}px ${h.ay * HAND_SCALE}px`, transform: `rotate(${rot}deg) scaleX(${flip ? -1 : 1})` }}>
      <Img src={staticFile(`presenter/rig/${h.f}.png`)} style={{ width: "100%", height: "100%" }} />
    </div>
  );
};

const armGeom = (side: 1 | -1, t: number, tr: ArmTrack, talk: number) => {
  const g = sample(t, tr, side);
  const s = SLEEVE[side];
  let wx = s[0] + g.w[0] + Math.sin(t * 1.3 + side) * 4, wy = s[1] + g.w[1] + Math.sin(t * 1.7 + side * 2) * 5 - talk * 10;
  let a = g.a;
  if (g.gest === "wave") { const o = Math.sin(t * 10) * Math.min(1, g.k * 2); a += o * 22 * side; wx += o * 14 * side; }
  if (g.gest === "explain" || g.gest === "present") { a += Math.sin(t * 3) * 5 * side; wy += Math.sin(t * 2.6) * 8; }
  const { el, wr } = ik(s, [wx, wy], side, g.bend);
  const d = `M${s[0]} ${s[1]} Q ${el[0]} ${el[1]} ${(el[0] + wr[0]) / 2} ${(el[1] + wr[1]) / 2} T ${wr[0]} ${wr[1]}`;
  return { d, wr, deg: a, flip: side === -1, g };
};

export const RigFarmer: React.FC<{ x: number; y: number; h: number; t: number; talk?: number; mood?: Mood; left: ArmTrack; right: ArmTrack }> = ({ x, y, h, t, talk = 0, mood = "smile", left, right }) => {
  const sc = h / BH;
  const bp = (t % 3.6) / 3.6;
  const blink = bp > 0.955 ? 1 : 0;
  const breathe = 1 + Math.sin(t * 2.2) * 0.007;
  const sway = Math.sin(t * 1.1) * 1.0 + talk * 1.2 * Math.sin(t * 8);
  const bounce = -Math.abs(Math.sin(t * 7)) * 8 * Math.min(1, talk * 2);
  const arms = ([-1, 1] as const).map((side) => armGeom(side, t, side === -1 ? left : right, talk));
  return (
    <div style={{ position: "absolute", left: x - (BW / 2) * sc, top: y - h, width: BW * sc, height: h }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: BW, height: BH, transformOrigin: "0 0", transform: `scale(${sc})` }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${BW / 2}px ${BH}px`, transform: `translateY(${bounce}px) rotate(${sway}deg) scale(1, ${breathe})` }}>
          <Img src={staticFile("presenter/rig/body.png")} style={{ position: "absolute", left: 0, top: 0, width: BW, height: BH }} />
          <svg viewBox={`0 0 ${BW} ${BH}`} width={BW} height={BH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <defs>
              <filter id="armTex" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" result="n" />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.22 0" result="na" />
                <feComposite in="na" in2="SourceGraphic" operator="in" result="tx" />
                <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="tx" /></feMerge>
              </filter>
            </defs>
            {arms.map((A, i) => (
              <g key={i}>
                <path d={A.d} stroke={INK} strokeWidth={86} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={A.d} stroke={ARM_FILL} strokeWidth={62} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#armTex)" />
                <path d={A.d} stroke={ARM_DARK} strokeWidth={14} fill="none" strokeLinecap="round" transform="translate(9 6)" opacity={0.55} />
              </g>
            ))}
            <Mouth f={FACE} talk={talk} mood={mood} blink={blink} />
          </svg>
          {arms.map((A, i) => {
            const g = A.g;
            const same = g.hand === g.prevHand || g.mixHand >= 1;
            return (
              <React.Fragment key={i}>
                {!same && <HandImg id={g.prevHand} x={A.wr[0]} y={A.wr[1]} deg={A.deg} flip={A.flip} op={1 - g.mixHand} />}
                <HandImg id={g.hand} x={A.wr[0]} y={A.wr[1]} deg={A.deg} flip={A.flip} op={same ? 1 : g.mixHand} />
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
