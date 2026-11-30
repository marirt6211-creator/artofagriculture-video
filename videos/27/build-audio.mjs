// v27 mix plan: every cue from the same words the scenes use (src/v27/vo.json).
import fs from "fs";
const VO = JSON.parse(fs.readFileSync("src/v27/vo.json", "utf8"));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const S = (n) => VO.segs.find((s) => s.n === n).start;
const Wd = (n, w, k = 0) => VO.words.filter((x) => x.line === n && norm(x.w) === norm(w))[k]?.s ?? S(n);
const LAST = VO.words.at(-1).e, END0 = +(LAST + 0.5).toFixed(2), END = +(END0 + 2.9).toFixed(2);
const L = "public/sfx-lib/", X = "public/v27/sfx/";
const sfx = [];
const add = (f, t, v, off = 0) => sfx.push([f, +t.toFixed(3), v, off]);
// transitions (alternating whoosh / sweep, not every cut)
[[S(2), "whoosh"], [S(3) - 0.05, "sweep"], [S(4) - 0.05, "whoosh"], [S(6) - 0.1, "sweep"], [S(7) - 0.1, "whoosh"], [S(9) - 0.05, "sweep"], [Wd(9, "go") - 0.1, "whoosh"], [S(10) - 0.1, "sweep"], [S(11) - 0.1, "whoosh"]]
  .forEach(([t, f]) => add(L + f + ".wav", t + 0.12, 0.3, 0.3));
// keyword pops
[Wd(1, "mimosa"), Wd(1, "shy"), Wd(3, "blink"), Wd(9, "bugs"), Wd(10, "learns")].forEach((t) => add(L + "pop.wav", t, 0.4));
// stamps / strikes
[Wd(3, "fainted"), Wd(9, "dead")].forEach((t) => add(L + "stamp.wav", t + 0.1, 0.45));
[Wd(4, "muscles") + 0.2, Wd(4, "nerves") + 0.2].forEach((t) => add(L + "strike.wav", t, 0.35));
// sparkles
[Wd(1, "shy") + 0.3, Wd(6, "water") + 0.15, Wd(11, "amazing") + 0.15].forEach((t) => add(L + "chime.wav", t, 0.3));
// like / subscribe (mid video + end card)
add(L + "click.wav", Wd(5, "like") + 0.05, 0.5); add(L + "click.wav", Wd(5, "subscribe") + 0.15, 0.5); add(L + "ping.wav", Wd(5, "subscribe") + 0.25, 0.35);
add(L + "click.wav", END0 + 0.95, 0.55); add(L + "click.wav", END0 + 1.45, 0.55); add(L + "ping.wav", END0 + 1.55, 0.4);
// the touch + the science
add(X + "flop.wav", Wd(2, "touch") + 0.05, 0.4, 0.05);
add(X + "zap.wav", Wd(8, "electric"), 0.45, 0.1);
add(X + "water.wav", Wd(8, "rushes") - 0.05, 0.5, 0.1);
add(X + "flop.wav", Wd(8, "flop"), 0.55, 0.05);
// pot drops (same rhythm as the picture)
const da = Wd(10, "dropped") - 0.25, db = Wd(10, "happens") + 0.3, per = (db - da) / 5;
for (let k = 0; k < 4; k++) add(L + "thud.wav", da + per * (k + 0.6), 0.32);
add(L + "pop.wav", Wd(10, "remembers"), 0.3);
const plan = {
  vo: "public/v27/vo.wav", voJson: "src/v27/vo.json", length: END,
  music: [["videos/27/music/a.mp3", "0", 0.1, END, 1.2]],
  duck: { threshold: 0.02, ratio: 8, attack: 15, release: 300 },
  musicKeys: [[0, 0.3], [1.0, 0.16], [LAST, 0.16], [END0 + 0.2, 0.42], [END - 0.2, 0.35]],
  musicEq: "equalizer=f=2500:t=q:w=1.2:g=-6,equalizer=f=1000:t=q:w=1:g=-3",
  sfxGain: 0.45, voGain: 1.15, sfx,
};
fs.writeFileSync("videos/27/audio.json", JSON.stringify(plan, null, 1));
console.log("sfx", sfx.length, "END", END);
