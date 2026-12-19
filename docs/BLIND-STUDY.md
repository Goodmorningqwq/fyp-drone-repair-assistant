# Photo-only farmer workflow • Version 3

## Result

Two official accident images yielded zero matching findings across four report-level damage categories. The same result occurred on repeat. This is a failure to recover documented damage in a small pilot. It cannot estimate population accuracy, specificity or precision. The reports do not certify which features are visible from each angle. No clear report-negative controls were available.

## Official comparisons

| Photo and source | Documented damage grouped for scoring | Other evidence excluded from scoring | Farmer result in both runs |
|---|---|---|---|
| A1-0 • SAMISAMI AG V2 • [JTSB final, photo on p. 1 and damage in §2](https://jtsb.mlit.go.jp/aircraft/rep-acci/AA2024-6-2-JU32367E6C22.pdf) | Blades 1, 3 and 4 grouped as blade. Bent GPS antenna grouped as sensor. | Bent left skid and damaged transmitter | No flags. Inspection suggested. |
| B2-1 • UAV-E6150FA • [JTSB interim p. 2, item 3](https://jtsb.mlit.go.jp/aircraft/rep-acci/keika20250529-JU323659D902.pdf#page=2) | Broken arms 1 and 6 grouped as frame. Damaged blade 5 grouped as blade. | Internal motor winding damage, skid damage and tablet damage | No flags. Inspection suggested. |

The sensor mapping is broad. Bending may fall below the detector's displacement threshold. Removing this category leaves 0/3. More conservatively, the shortened blades in A and separated arm assembly in B give two visually apparent targets, both missed. These visibility judgements require independent review. Neither a detached assembly nor a single photo alone establishes the cause. The second report is interim. The lower-resolution interim view of A is the same scene and was excluded.

The independent visual calls both returned empty lists in the first run of each report. The critique is restricted to proposed signs. No new category can be introduced after a shared omission. B received two clear-view ratings despite the omissions.

## Additional gallery views

Six additional views from four previously studied salvage lots were excluded from official scoring. Listing descriptions refer to the whole lot. Different angles of one aircraft are correlated.

| Local image | Agreed | Needs a closer look | First contact |
|---|---|---|---|
| [6173667/8](../sources/6173667/8.jpg) | — | Frame, wiring | Specialist |
| [6173667/2](../sources/6173667/2.jpg) | Casing or tank | — | Specialist |
| [5033163/4](../sources/5033163/4.jpg) | — | — | Inspection |
| [5033163/9](../sources/5033163/9.jpg) | — | Wiring | Specialist |
| [5590064/4](../sources/5590064/4.jpg) | — | Frame | Specialist |
| [6174988/5](../sources/6174988/5.jpg) | — | — | Inspection |

[Gallery provenance](PAIRED-STUDY.md). The [T50 seller](https://www.underwriterssalvagecompany.com/Listing/Details/5033163/DJI-Agras-T50) describes body and propeller damage, neither flagged in these views. The [N6492 seller](https://www.underwriterssalvagecompany.com/Listing/Details/5590064/DJI-Agras-T50-3WWDZ40B-N6492) records broken arms, consistent with the review flag. Neither comparison establishes per-image truth.

## Reproduction

[Browser harness](../evaluation/blind.cjs) opens a fresh context per image, checks the outgoing request and records the uploaded JPEG hash. Empty text, state and prior signs. The original in-image markings such as rotor numbers, orientation, skid labels and gallery watermarks remain. No external captions, filenames, report text or aircraft identities are provided to the model. The server supplies fixed task instructions. No model was identified and no model-specific manual was retrieved. Two image calls and one critique per case, all 30 calls successful on gpt-6-luna with medium reasoning requested. Repeats count only for consistency.

Run python evaluation/score_blind.py offline on [eight initial results](../evaluation/results/blind-results.json) and [two repeats](../evaluation/results/blind-repeat.json). For live replication use a separate project copy with empty output paths, the local server, Chrome and Playwright. Run node evaluation/blind.cjs --live and node evaluation/blind.cjs --live --repeat. Existing rows resume by file. Live calls incur costs. The original report images came from embedded PDF objects using extract_reports.py with pypdf and Pillow. Retain originals locally and check publication rights before redistributing.

## Implications for LORA

The chat currently recommends a contact or service setting. In 8/8 distinct cases there was no ranked repair site. Neither inspection nor specialist inspection fixes the repair level. Chapter 2 distinguishes restoring the aircraft from deciding what happens to the removed item. An on-site exchange can coexist with workshop repair. Manufacturer support is a referral and may direct work to different sites.

Suggested farmer wording for uncertain photos — “Contact a drone service centre for inspection. Repair location is still open. Send a close-up of the damaged area and the model label if available.” Keep removed-part disposition unresolved in Debug. For a future evaluation, freeze the workflow, add a check capable of discovering missed signs, then test on unseen incidents with independent visibility labels, intact controls and verified service records for repair-level assessment.
