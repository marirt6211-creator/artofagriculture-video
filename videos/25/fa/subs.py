# Persian subtitles for v25 (Humic Acid, vertical) → ASS, burned in with ffmpeg/libass. Times from src/v25/vo.json.
import json, re, sys
VO = json.load(open('src/v25/vo.json'))
norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower())
def words(n): return [w for w in VO['words'] if w['line'] == n]
seg = {s['n']: s for s in VO['segs']}
FA = {
1: [(None, "تا حالا فکر کرده‌اید چرا بعضی خاک‌ها گیاه سالم پرورش نمی‌دهند،"), (("even", 0), "حتی وقتی آب و کود کافی می‌گیرند؟")],
2: [(None, "یکی از موادی که به بهتر شدن شرایط خاک کمک می‌کند، هیومیک اسید است.")],
3: [(None, "هیومیک اسید یک ماده‌ی آلی است"), (("formed", 0), "که از تجزیه‌ی طولانی‌مدت بقایای گیاهی و جانوری در خاک ساخته می‌شود.")],
4: [(None, "نقش مهمی در بهبود ساختار خاک دارد،"), (("helping", 0), "به نگه‌داشتن رطوبت خاک کمک می‌کند"), (("and", 0), "و برخی مواد مغذی را برای گیاه در دسترس‌تر می‌کند.")],
5: [(None, "همچنین می‌تواند به رشد ریشه کمک کند"), (("and", 0), "و فعالیت زیستی مفید در خاک را افزایش دهد.")],
6: [(None, "هیومیک اسید معمولاً به سه شکل عرضه می‌شود:"), (("liquid", 0), "مایع، پودر و گرانول.")],
7: [(None, "هر شکل روش مصرف خودش را دارد؛"), (("so", 0), "پس مقدار مناسب به غلظت محصول، نوع گیاه و شرایط خاک بستگی دارد.")],
8: [(None, "اما یادتان باشد، هیومیک اسید جایگزین کودهای NPK نیست.")],
9: [(None, "در کنار آن‌ها کار می‌کند تا شرایط بهتری برای رشد گیاه فراهم شود.")],
10: [(None, "پس گیاه سالم از خاک سالم شروع می‌شود!")],
11: [(None, "اگر این نوع محتوا را دوست دارید،"), (("follow", 0), "کانال هنر کشاورزی را دنبال کنید.")],
}
def at(n, w, k):
    hits = [x for x in words(n) if norm(x['w']) == w]
    if len(hits) <= k: sys.exit(f"word {w} not in line {n}")
    return hits[k]['s']
cues = []
for n in sorted(FA):
    parts = FA[n]
    starts = [seg[n]['start'] if sp is None else at(n, *sp) for sp, _ in parts]
    for i, (sp, txt) in enumerate(parts):
        a = starts[i] - 0.08
        b = starts[i + 1] - 0.05 if i + 1 < len(parts) else seg[n]['end'] + 0.35
        cues.append([a, b, txt])
cues[-1][1] = VO['words'][-1]['e'] + 2.2  # hold the last line to the end
for i in range(len(cues) - 1):
    cues[i][1] = min(cues[i][1], cues[i + 1][0] - 0.04)
ts = lambda x: f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"
out = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 0", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       # BorderStyle 3 = box behind text (OutlineColour = box, alpha 0x38 ≈ 78% opaque); bottom, above the Shorts title area
       "Style: FA,Vazirmatn,74,&H00FFFFFF,&H00FFFFFF,&H38100C08,&H00000000,1,0,0,0,100,100,0,0,3,16,0,2,70,70,300,-1", "",
       "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
for a, b, t in cues:
    out.append(f"Dialogue: 0,{ts(a)},{ts(b)},FA,,0,0,0,,{{\\fad(120,120)}}‫{t}‬")
open('videos/25/fa/subs-fa.ass', 'w').write("\n".join(out) + "\n")
# SRT too
def st(x): ms=int(round(x*1000)); return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
open('videos/25/fa/humic-acid-fa.srt','w').write("\n".join(f"{i+1}\n{st(a)} --> {st(b)}\n{t}\n" for i,(a,b,t) in enumerate(cues)))
print(len(cues), "cues")
