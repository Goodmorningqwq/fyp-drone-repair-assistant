# V4 photo-only comparison

## Main finding

V4 surfaced a documented arm break for inspection on the first run. Both versions missed the blade and antenna categories on the SAMISAMI and the blade category on the EAMS. Neither version accepted a report-matched sign at the stricter threshold. Results are too sparse and inconsistent to establish an accuracy improvement.

| First run, identical uploads | V3 | V4 |
|---|---:|---:|
| Report categories flagged, including review | 0/4 | 1/4 |
| Report categories accepted by the workflow | 0/4 | 0/4 |
| Incidents with any matching flag | 0/2 | 1/2 |
| Photos with any flag, including salvage views | 4/8 | 7/8 |
| Photos with an accepted sign | 1/8 | 0/8 |
| Model calls across eight photos | 24 | 32 |
| Gateway tokens, input plus output | 130,731 | 203,219 |
| Median time from first call start to last call end | 12.1 s | 20.2 s |

## Photo-by-photo comparison

The entries below are inspection flags unless marked accepted. A dash indicates no finding. No entry establishes a confirmed diagnosis.

| Source | V3 | V4 | V4 first contact |
|---|---|---|---|
| [SAMISAMI, JTSB final](https://jtsb.mlit.go.jp/aircraft/rep-acci/AA2024-6-2-JU32367E6C22.pdf), A1-0 | — | — | Inspection |
| [EAMS, JTSB interim](https://jtsb.mlit.go.jp/aircraft/rep-acci/keika20250529-JU323659D902.pdf#page=2), B2-1 | — | Arm, landing gear | Inspection due to conflicting observations |
| DJI T40 6173667/8 | Arm, wiring | Blade, arm, wiring | L2 |
| DJI T50 5033163/4 | — | Wiring | L2 |
| DJI T50 5033163/9 | Wiring | Wiring | L2 |
| DJI T50 5590064/4 | Arm | Blade, arm | L2 |
| XAG P150 6174988/5 | — | Blade | L2 |
| DJI T40 6173667/2 | Casing or tank, accepted | Casing or tank | L2 |

The [V3 reference](BLIND-STUDY.md) groups the first report into blade and antenna damage and the second into arm and blade damage. The newly represented landing gear damage also matches the second report. It is outside the frozen denominator. The report categories describe the aircraft, with no guarantee that each is visible from this angle. The six [salvage views](PAIRED-STUDY.md) have no reliable per-image labels. A larger number of flags could include false alarms. No defensible estimate of precision, specificity or general accuracy follows. These are development examples already examined when designing V4. Use fresh incidents, verified undamaged controls and independent visibility labels for validation.

## Repeatability and failures

On the two planned repeats V3 again matched 0/4. V4 flagged the SAMISAMI blade and the EAMS blade and arm, giving 3/4 at review level only. Neither workflow accepted a match. Do not pool runs or select the best run. One EAMS repeat survey returned a valid skid sign with skid in the subsystem list. The parser rejected that survey and the remaining checks produced a partial response. The deployed parser maps known component codes to their subsystems without turning subsystem labels into findings. The recorded response passed local replay after this fix. The saved scores remain as observed. During setup an initial submission was stopped when the harness was listening for the old route. It was excluded from logical call and token totals. These totals describe recorded runs only.

## Method

The [V4 runner](../evaluation/blind-v4.cjs) checks SHA-256 of each original browser-uploaded JPEG against [V3](../evaluation/results/blind-results.json) before continuing. Each photo starts a new context with empty text, state and prior signs. Embedded markings remain. No filenames, model names, reports or reference labels enter inference. No manual can be selected without model evidence. Both versions used the configured gpt-6-luna endpoint with medium effort requested.

V4 adds a browser-generated mosaic of four overlapping regions derived from that same JPEG. Whole-image, regional and independent inspections run in parallel. Each records visible parts and image quality. A fourth call reviews evidence and may introduce overlooked signs for inspection. Acceptance requires two clear surveys reporting the sign, critique support, no conflicting evidence and no failed call. V3 required both of its two visual checks to be clear and in agreement plus critique support. Comparing the systems cannot isolate the effect of any one change.

## Maintenance levels

The proposed network uses L1 for a mobile service team, L2 for a specialist workshop and L3 for manufacturer support. A contact level indicates whom to approach first. A preliminary repair level is only shown for an eligible field or workshop scenario. A referral to L3 leaves the actual repair location unresolved. All eight first runs left repair level pending. No photo justified deciding the removed item's disposition. No provider was contacted. The illustrative provider profiles and timings are unverified. Accident reports do not validate maintenance location.

Run `python evaluation/score_v4.py` locally to compare [V4 first runs](../evaluation/results/blind-v4-results.json), [V4 repeats](../evaluation/results/blind-v4-repeat.json) and the frozen V3 files. Run `python -m unittest discover tests` for regression checks. With Chrome and Playwright installed, `node tests/v4-ui.cjs` replays the bilingual interface and synthetic L1/L2/L3 examples without model calls. To perform paid reruns, archive output JSON in a separate workspace first. Use `node evaluation/blind-v4.cjs --live` and `node evaluation/blind-v4.cjs --live --repeat`. The harness resumes existing files by photo ID.
