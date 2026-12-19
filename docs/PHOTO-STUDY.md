# Public photo pilot • 18 December 2026

## Sources

1. [Underwriters Salvage Company, N110AG, XAG P100 Pro](https://underwriterssalvagecompany.com/Listing/Details/5893260/N110AG-XAG-P100-PRO). The [local gallery](../sources/N110AG) holds 19 public listing photographs of one lot including accessories and duplicate views. The seller's damage description concerns the entire lot. It does not label each photo. Keep attribution and watermarks intact. No publication licence has been established. Obtain permission before reproducing photos in a report.
2. [Japan Transport Safety Board interim report, JU32367E6C22, p. 2](https://jtsb.mlit.go.jp/aircraft/rep-acci/keika20240627-JU32367E6C22.pdf#page=2) and [final report](https://jtsb.mlit.go.jp/aircraft/rep-acci/AA2024-6-2-JU32367E6C22.pdf). The [local interim PDF](../sources/JTSB.pdf) shows a SAMISAMI AG V2 after a spraying practice accident. The report documents propeller damage. This different aircraft is suitable for checking rejection of unsupported models. Do not apply the XAG rules. The PDF was not sent to the model.

## What was actually tested

Four preselected views from the first source went through the local /suggest route twice using the existing gpt-6-luna gateway with medium reasoning requested. The browser re-encoded the image without the filename, caption, source metadata or damage list. The first and second passes used different prompts. The second asked for specific visible features and uncertainty. Subject notes were corrected after visual review and were never sent to the model. This is a comparison of prompts on the same lot, not an independent accuracy estimate.

| File prefix | Visible subject | Initial topic | Revised topic | Interpretation |
|---|---|---|---|---|
| 3d2359 | Cylindrical assembly with hose | Arm | Extension rod | Exact component unresolved. Verify with a wider view. |
| 11e285 | Propeller, hub and motor | Propeller | Motor bracket | Several parts in frame. No reliable damage label. |
| bf8724 | Arm and propulsion assembly with visible wire ends | Arm | Arm | The second reply did not mention the wire ends. Its claim of detachment requires review. |
| ce65c1 | Handheld controller in a case | Unknown | Unknown | A remote controller is outside the flight-controller rule. |

All eight responses kept the aircraft model, inspection answers, cause, permissions and maintenance decision out of the image-only state. This tests the application guard. It does not demonstrate reliable diagnosis. A missed feature is especially important where an apparently intact part could mask a hazard.

[First run](../evaluation/results/photo-initial.json) and [second run](../evaluation/results/photo-results.json) include direct image URLs, source hashes, model outputs and reported reasoning usage. To repeat with permission, run the local planner and use `node evaluation/photo-pilot.cjs --live` with Playwright and Chrome installed. This submits the same four public images, may incur charges and overwrites photo-results.json. Archive previous results first.

## Next evaluation

Have a qualified reviewer label the component, visible evidence and acceptable uncertainty before the next run. Use independent aircraft and separate incidents for evaluation. Include intact parts, misleading angles and unsupported aircraft. Record omissions and false reassurance separately. Do not count repeated views as different aircraft.
