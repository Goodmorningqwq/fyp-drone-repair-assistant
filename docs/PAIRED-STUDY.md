# One photo, two visual checks

## Result

On eight selected public images, agreement reduced unsupported flags from one to zero against the provisional labels. It did not increase the number of matched signs. Passing through every suggestion recovered one more labelled sign at the cost of three extra unsupported flags compared with the first pass. Neither result establishes accuracy on a new aircraft.

| Rule | Matched signs | Additional flags | Missed signs | Exact sets of signs |
|---|---:|---:|---:|---:|
| First call alone | 9 | 1 | 2 | 5/8 |
| Both calls agree | 9 | 0 | 2 | 6/8 |
| Either call flags it | 10 | 4 | 1 | 4/8 |

The application shows shared signs as observations and keeps disagreements under **Needs a closer look**. A service provider sees the uncertain signs as well. The combined report therefore still exposes the reader to the four extra flags. In the two N6492 photos both first passes missed the blade label. The other pass caught one. Agreement alone would miss both. No visible sign is a clearance decision.

## Source selection

34 new gallery images were screened across four separate Underwriters Salvage Company listings. Two views per listing were selected before gateway evaluation. The 19 earlier N110AG views were excluded from this run. Numbers identify positions in the saved gallery lists.

| Listing | Local gallery | Selected views |
|---|---|---|
| [DJI Agras T40, N283CF](https://www.underwriterssalvagecompany.com/Listing/Details/6173667/N283CF-2024-DJI-Agras-T40) | [10 files](../sources/6173667) | 7 and 3, including a remote control |
| [DJI Agras T50](https://www.underwriterssalvagecompany.com/Listing/Details/5033163/DJI-Agras-T50) | [10 files](../sources/5033163) | 2 and 6 |
| [DJI Agras T50, N6492](https://www.underwriterssalvagecompany.com/Listing/Details/5590064/DJI-Agras-T50-3WWDZ40B-N6492) | [4 files](../sources/5590064) | 1 and 2 |
| [XAG P150, N283DA](https://underwriterssalvagecompany.com/Listing/Details/6174988/N283DA-2025-XAG-P150) | [10 files](../sources/6174988) | 8 and 9, ambiguous folded blades |

Files are local research material. Check permission before republishing. Listing-level damage is not a label for each view. These aircraft are outside the P100 and P100 Pro manual register. The farmer report applies no model-specific maintenance allocation.

## Method and limits

Codex marked 11 visible signs across the eight views before inference. Four categories were used per image, giving 32 binary comparisons. These categories were structural breaks, casing or tank damage, exposed wiring and broken or missing blades. A negative label means no clear evidence in that view. Partial visibility, image resolution and normal disassembly complicate labelling. Labels require independent expert review. The sample was deliberately selected and repeated views are correlated.

Two concurrent gpt-6-luna requests with medium reasoning received identical re-encoded image bytes. The first examined the scene, the second focused on discontinuities and edges. Neither saw the other's response, file name, listing, farmer description or reference labels. Both use the same gateway model and may share errors. All 16 responses were usable. Median slower-call duration was 8.17 seconds, excluding upload preparation and display. Two requests may cost more than one.

[Reference file](../evaluation/results/photo-reference.json) • [Per-photo outputs](../evaluation/results/paired-results.json) • [Scoring script](../evaluation/paired_pilot.py)

Run `python evaluation/paired_pilot.py` to recompute counts offline. The optional --live flag requires Pillow, makes 16 requests and overwrites the results. Archive them first. For a stronger trial, use unseen incidents, a second blinded reviewer and a larger set of verified blade and wiring faults.
