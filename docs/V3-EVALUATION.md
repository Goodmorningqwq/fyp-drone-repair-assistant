# AAE21 · Version 3 evaluation

## Decision

Use the prototype to demonstrate evidence collection and technician review. Keep uncertain observations visible. Requiring both passes to rate the image clear and a supporting critique reduced extra flags but also withheld six correctly identified signs from the stronger findings. Never interpret an empty result as clearance.

## What was built

| Stage | Implementation and evidence |
|---|---|
| 1. Case memory | The farmer chat restores notes, structured fields, the latest resized photo and its observations from tab session storage. A correction can supersede an earlier value. New case clears the working case. |
| 2. Visual triage | Two calls see the same re-encoded photo separately. The nine sign codes cover airframe, propulsion, battery, spraying and flight control. Caption extraction is separate. |
| 3. Evidence retrieval | The server filters the [register](../data/oem.json) by reported model and component, checks the file hash and returns the source locator. A reviewer selects the governing scope before the regulatory lookup. |
| 4. Critique | A separate request receives the photo when provided, proposed signs, reported facts and matched excerpts. It can select only proposed signs and supplied rule IDs. Invalid responses go to review. The calls share a model and can share errors. |
| 5. Execution wrapper | [Local checks](../core/execution.py) examine the source digest, rule and register version, review record format, applicability, conflicts and verification flags. Complex mainland China scenarios also check each provider’s reported organisational approval. The wrapper cannot authenticate records or establish legal applicability. |
| 6. Handoff | Choosing Open in technician view transfers the report, photo and draft fields. Source scope, resolution of uncertainties, provider eligibility and final confirmation stay with the reviewer. |
| 7. Comparison | [Recorded responses](../evaluation/results/v3-results.json) contain image hashes, call timing, token counts, structured observations and critique results. [Offline scoring](../evaluation/v3_pilot.py) uses the same two observations for each comparison. |

## Live photo comparison

The run used 24 calls to the gateway configured as gpt-6-luna with medium reasoning. The model identity is the gateway’s reported identity. Eight photos came from four [public salvage listings](../evaluation/results/photo-reference.json). The first two calls ran concurrently. The critique followed both. The aircraft model came from the listing. The model did not see reference labels or seller damage descriptions. All 24 requests returned usable results.

Only the four originally labelled categories were scored, covering frame, housing, wiring and propeller damage. There were 11 provisionally labelled signs across 32 image-category pairs. Two views per lot are correlated. The labels were assigned by Codex before the earlier experiment. They are neither independent expert assessments nor a held-out test. The five additional sign categories remain unscored.

| Selection rule | Matched | Extra | Missed | Exact views |
|---|---:|---:|---:|---:|
| Whole-image pass | 9 | 3 | 2 | 4/8 |
| Agreement across both passes | 9 | 2 | 2 | 4/8 |
| Agreement plus critique, before image-quality filter | 9 | 1 | 2 | 5/8 |
| Strict Version 3 findings | 3 | 0 | 8 | 4/8 |
| All signs displayed, including uncertain items | 9 | 4 | 2 | 3/8 |

An extra sign is absent from the provisional labels. A missed sign is present in those labels and absent from the selected set. Exact means the four scored categories match the reference for that image. Strict findings require both passes to rate the view clear, both to agree, the critique to retain the sign and no recorded conflict or request failure. The photo-quality filter accounted for most of the loss. The visible review queue preserves the uncertain signs, including four additional flags. The critique cannot discover a sign missed by both initial passes.

The critic selected a relevant manual rule on only one of eight photo-only examples. Retrieval succeeded for all eight. General inspection passages rarely establish a particular visual defect. Evidence relevance and visual agreement are separate. A lack of relevant evidence requires technician review even when the model calls agree.

Median call durations were 7.98 seconds for pass one, 8.44 seconds for the slower of the paired calls and 16.76 seconds for the slower call plus critique. These figures exclude interface overhead. The gateway reported 129,635 input and 4,001 output tokens, including 3,223 reasoning tokens, for the comparison.

## Additional end-to-end case

The [browser run](../evaluation/results/v3-browser.json) used one public [N110AG photo](PHOTO-STUDY.md) and scripted notes. The caption described a possible bent P100 Pro arm. The software retrieved ARM-01 on printed page 166 and left the inspection finding unknown. Both visual calls flagged wiring with limited clarity. After a farmer-page reload, a scripted follow-up reported technician confirmation. The draft changed to Yes while preserving the reported aircraft. The technician view received the photo and draft, retained unknown source scope and withheld a decision pending checks. These scripted notes are not testimony about the accident.

The combined submission used four calls and the follow-up used two. The [Debug screenshot](../sources/v3-debug.png) captures the actual mixed-input run. Debug shows call state, usage, returned structured fields, source links and policy decisions. The deterministic decision engine does not read model-generated permissions.

## Source scope

The register contains 14 P100 family cases. Three additional documents provide guidance only. They do not extend provider allocation to these aircraft.

- [DJI Agras T40/T20 P v1.4](../sources/t40.pdf#page=63), printed page 61.
- [DJI Agras T50/T25 v1.0](../sources/t50.pdf#page=75), printed page 73.
- [XAG P150 2024 v1.2.2](../sources/p150.pdf#page=40), printed page 36.

The [Chinese Ministry of Transport publication](https://xxgk.mot.gov.cn/2020/gz/202401/t20240103_3980656.html) is the source for the selected CCAR-92 article 92.619 profiles. Neither the aircraft name nor the use of an Australian handbook establishes jurisdiction. The reviewer must check governing editions, design category and task classification.

## Reproduction and outstanding validation

Run the following in fypv2 without submitting further API requests.

    python -m unittest
    python evaluation/pilot.py
    python evaluation/v3_pilot.py
    node tests/handoff-test.cjs

All 31 unit tests and 15 engineering scenarios passed. The farmer and technician browser suites passed. The live mixed-input run covered farmer refresh, correction, handoff and the unresolved evidence gate. A later test of reloading the technician page passed with a simulated DOM. The subsequent Chrome replay using saved results also passed the technician reload, handoff and blocked decision checks. See [README](DETAILS.md) for optional live runs.

Before claiming field performance, obtain independent reference decisions using the [review worksheet](REVIEW.md), label unseen aircraft with qualified reviewers, measure omissions and false reassurance, and test the interface with operators. Treat the present results as development evidence only.


