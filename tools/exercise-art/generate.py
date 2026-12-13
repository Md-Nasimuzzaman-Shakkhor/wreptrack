"""Writes public/exercises/<muscle>/<slug>.svg for the 72 catalogue exercises.
Run from the repo root:  python tools/exercise-art/generate.py   (add --sheet to also write a review contact sheet)."""
import os, sys, re
sys.path.insert(0, os.path.dirname(__file__))
from figure import wrap
import poses_a as A, poses_b as B

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
cat = open(os.path.join(ROOT, "src/content/exercise-catalog.ts"), encoding="utf8").read()
ENTRIES = re.findall(r'slug: "([^"]+)",\s+name: "([^"]+)",\s+muscleGroup: "(\w+)"', cat)

ART = {
    "lat-pulldown": lambda: A.pulldown("normal"),
    "wide-grip-lat-pulldown": lambda: A.pulldown("wide"),
    "close-grip-lat-pulldown": lambda: A.pulldown("close"),
    "seated-cable-row": A.seated_row,
    "chest-supported-row": A.chest_supported_row,
    "barbell-bent-over-row": A.barbell_row,
    "single-arm-dumbbell-row": A.db_row,
    "t-bar-row": A.t_bar_row,
    "straight-arm-pulldown": A.straight_arm_pulldown,
    "assisted-pull-up": A.assisted_pull_up,
    "pull-up": A.pull_up,
    "deadlift": A.deadlift,
    "barbell-bench-press": A.bench_press,
    "incline-barbell-press": lambda: A.incline_press("barbell"),
    "decline-bench-press": A.decline_press,
    "flat-dumbbell-press": lambda: A.supine(equip="dumbbell")[0],
    "incline-dumbbell-press": lambda: A.incline_press("dumbbell"),
    "dumbbell-chest-fly": A.dumbbell_fly,
    "cable-chest-fly": A.cable_chest_fly,
    "pec-deck-fly": A.pec_deck,
    "push-ups": A.push_up,
    "machine-chest-press": A.machine_chest_press,
    "smith-machine-bench-press": A.smith_bench,
    "cable-crossover": A.cable_crossover,
    "seated-shoulder-press": lambda: A.seated_press("dumbbell"),
    "standing-barbell-press": A.standing_press,
    "dumbbell-shoulder-press": lambda: A.seated_press("dumbbell", back=False),
    "arnold-press": A.arnold,
    "dumbbell-lateral-raise": lambda: A.lateral_raise_front(False),
    "cable-lateral-raise": lambda: A.lateral_raise_front(True),
    "front-dumbbell-raise": A.front_raise,
    "rear-delt-fly": A.rear_delt_fly,
    "reverse-pec-deck": A.reverse_pec_deck,
    "face-pull": A.face_pull,
    "upright-row": A.upright_row,
    "machine-shoulder-press": A.machine_press,
    "standing-barbell-curl": lambda: B.curl("barbell"),
    "ez-bar-curl": lambda: B.curl("ez"),
    "dumbbell-biceps-curl": lambda: B.curl("db"),
    "hammer-curl": lambda: B.curl("db", "neutral"),
    "incline-dumbbell-curl": B.incline_curl,
    "preacher-curl": B.preacher_curl,
    "cable-biceps-curl": B.cable_curl,
    "concentration-curl": B.concentration_curl,
    "spider-curl": B.spider_curl,
    "reverse-curl": lambda: B.curl("ez", "reverse"),
    "cross-body-hammer-curl": B.cross_body_curl,
    "machine-biceps-curl": lambda: B.preacher_curl(True),
    "cable-triceps-pushdown": lambda: B.pushdown("bar"),
    "rope-pushdown": lambda: B.pushdown("rope"),
    "overhead-cable-extension": B.overhead_cable_ext,
    "dumbbell-overhead-extension": B.db_overhead_ext,
    "skull-crushers": lambda: B.skull_crusher(False),
    "close-grip-bench-press": B.close_grip_bench,
    "triceps-kickback": B.kickback,
    "diamond-push-up": lambda: A.push_up(True),
    "ez-bar-skull-crusher": lambda: B.skull_crusher(True),
    "single-arm-cable-extension": lambda: B.pushdown("single"),
    "reverse-grip-pushdown": lambda: B.pushdown("bar", "reverse"),
    "assisted-triceps-dip": B.assisted_dip,
    "barbell-squat": B.squat,
    "leg-press": B.leg_press,
    "hack-squat": B.hack_squat,
    "leg-extension": B.leg_extension,
    "lying-leg-curl": B.lying_leg_curl,
    "seated-leg-curl": B.seated_leg_curl,
    "romanian-deadlift": B.rdl,
    "dumbbell-lunges": B.lunge,
    "bulgarian-split-squat": B.bulgarian,
    "standing-calf-raise": B.standing_calf,
    "seated-calf-raise": B.seated_calf,
    "hip-thrust": B.hip_thrust,
}

missing = [s for s, _, _ in ENTRIES if s not in ART]
extra = [s for s in ART if s not in {e[0] for e in ENTRIES}]
assert len(ENTRIES) == 72 and not missing and not extra, (missing, extra)

sheet = []
for slug, name, muscle in ENTRIES:
    svg = wrap(ART[slug](), name)
    d = os.path.join(ROOT, "public", "exercises", muscle)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, slug + ".svg"), "w", encoding="utf8").write(svg)
    sheet.append((muscle, slug, name, svg))
print(f"wrote {len(ENTRIES)} illustrations")

if "--sheet" in sys.argv:
    out = os.environ.get("SHEET", os.path.join(ROOT, "exercise-sheet.html"))
    cells = "".join(f'<figure style="margin:0;width:230px"><div style="width:230px;height:230px">{svg.replace("<svg ", "<svg width=230 height=230 ")}</div><figcaption style="font:12px sans-serif;color:#ccc">{m} · {n}</figcaption></figure>' for m, s, n, svg in sheet)
    open(out, "w", encoding="utf8").write(f'<body style="background:#08090B;display:flex;flex-wrap:wrap;gap:10px;padding:10px">{cells}</body>')
    print("sheet:", out)
