# Why V4 accepted 0 of 4 report categories

The denominator is two categories on each of two aircraft. It excludes skids, internal damage and controller damage. This measures report coverage, not population accuracy or visibility. Review [first calls](../evaluation/results/blind-v4-results.json), [repeat calls](../evaluation/results/blind-v4-repeat.json) and [the original scoring protocol](BLIND-STUDY.md).

| Target | First run | Repeat |
|---|---|---|
| A, blades | No sign codes. Overlap and occlusion cited. | One limited view questioned No. 4. Reviewer could not distinguish the second blade. |
| A, GPS antenna | No sign codes. Fine details obscured. | No sign codes. |
| B, arm | All three inventories described loose rotor hardware. Two explicitly located a detached arm. One frame vote. Reviewer accepted only skid and reported conflict. | One frame vote. Reviewer could not see a fracture. One survey failed parsing. |
| B, blade | No blade votes. | A vote concerned No. 1. The [interim report](../sources/keika20250529-JU323659D902.pdf) identifies blade No. 5. |

The [A final report](../sources/AA2024-6-2-JU32367E6C22.pdf) documents damage to blades 1, 3 and 4. The repeat result of 3/4 counts categories, including the wrong rotor in B. It does not mean three correctly located faults. Even category-level agreement cannot establish the mechanism.

## Replay

Run `python evaluation/audit_verification.py`. V4 needs two clear votes plus reviewer support and has a case-wide veto on errors or conflict. Allowing limited votes while retaining critique accepts signs on four salvage views but adds zero official matches. Two usable votes without critique also recover zero official categories. The parser fix preserves a skid vote, outside the denominator.

## Image-only experiment

Twelve fresh gpt-6-luna calls, medium effort requested, on four matching JPEG hashes. The [runner](../evaluation/geometry-probe.cjs) supplies the original image and a regional pass with four separate enlarged crops. [Three prompts](../evaluation/geometry_probe.py) request part, condition, location and visibility independently. No report labels, captions or case history were sent. [Raw responses](../evaluation/results/geometry-results.json) show two clear votes for a detached lower-right arm on B. The third check missed it. Two also identified a lower-right skid, so identity is still ambiguous. A produced no clear irregularity. No exact part, position and condition triple achieved unanimity on any photo. These are development observations from previously seen cases. The experiment has a different acceptance criterion and cannot replace the V4 benchmark.

## Next controlled change

Use the original image to locate components and assign stable region IDs. Reinspect only disputed regions with the parent image for context. Compare homologous blade spans and tip profiles where perspective permits. Keep a single structured finding per region with a visibility rating, visible condition and separate suspected fault. A detached assembly can be observed while fracture remains unresolved. Ask the reviewer to adjudicate each region individually. A failed call remains missing evidence. Keep global hazards and unresolved evidence blocking repair allocation. Score the correct component and location, track abstentions and false positives on intact examples, then validate with new incidents before deployment.
