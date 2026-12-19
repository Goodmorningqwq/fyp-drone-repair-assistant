# Agricultural UAV maintenance decision support

## Feasibility decision

Proceed with a three-case research prototype. Build a manual route first and test photo assistance as a separate extension subject to supervisor agreement. The research contribution is a traceable comparison of eligible providers and sites under incomplete evidence and changing resource delays. A successful image request demonstrates connectivity only.

The current Chapter 2 ends at §2.3. Treat the five decision states and two image passes in the handoffs as proposals for Chapter 3. The older note's Table 2.3 and references to §§2.4–2.7 do not correspond to the supplied chapter.

**Scope.** Start with XAG P100 and P100 Pro. Specify jurisdiction, model, variant and document revision for every case. Confirm whether the Australian handbook applies to the aircraft under study. Check regulatory scope and task classification independently before using [25] or [26]. Separate illustrative assumptions about staffing, approval and time from documentary evidence. The output supports planning. An authorised person retains responsibility for inspection and release.

## The first experiment

Hold the confirmed fault and provider qualifications fixed. Vary one supply delay and check whether the preferred site changes for the right reason. Then change one permission and check that speed cannot override it.

For illustration, assume both teams are eligible. Field delivery takes d hours from notification, followed by 1 hour for work and verification. Workshop transport takes 2 hours, followed by 1 hour in the queue and 1 hour for work and verification. These are invented test inputs with sequential activities, not service estimates.

| Change | Expected behaviour |
|---|---|
| d = 1 h | Field 2 h, workshop 4 h. Field is earlier. |
| d = 3 h | Both 4 h. Show the tie. Prefer the lower echelon only under a declared tie policy. |
| d = 5 h | Field 6 h, workshop 4 h. Workshop is earlier. |
| Delivery confirmed, ETA unknown | Retain field unranked. Show workshop at 4 h without claiming it is fastest. |
| Field approval denied, d = 1 h | Exclude field and show the restriction. |
| Field approval unknown | Flag field for review. Assess the workshop independently. |
| Low flow only | The replacement condition is unconfirmed. Do not rank sites for this replacement. |

These are development checks. Reserve unseen scenarios for independent evaluation.

## Three proposed demonstrations

| Case and evidence | What must be established | What the demonstration tests |
|---|---|---|
| A. P100 Pro tubing, [14], [AU handbook p. 167](https://support.hse-uav.com/hubfs/Knowledge%20Base/XAG/UAV/P100%20Pro/XAG%20P100%20Pro%20-%20Pilots%20Operating%20Handbook%20V1.0.pdf#page=167) | The replacement criterion concerns expansion or elongation due to chemical exposure. Record how that cause was established. | Distinguish a symptom from a confirmed condition. Vary stock and delivery. Verify field eligibility separately. |
| B. Flight controller, [12], [service manual v3.0, contents](https://support.hse-uav.com/hubfs/Knowledge%20Base/XAG/UAV/XAG%20Agricultural%20Drone%20Service%20Manual%20V3.0.pdf#page=11) | Retrieve the full passage at 14-55, check controller variant, existing configuration and target aircraft. The contents confirm the section location only. | If configuration applies, compare otherwise eligible sites with different software and skills. Repeat with one unknown qualification. Leave this rule disabled until verified. |
| C. P100 battery, [9], [manual printed p. 15](https://support.hse-uav.com/hubfs/Knowledge%20Base/XAG/UAV/P100%20User%20Manual-V1.0%20EN2022-11-04.pdf#page=18) | For specified damage including swelling the manual directs immediate discontinuation of use and contact with XAG or after-sales support. | Preserve the immediate instruction even if provider information is absent. Leave subsequent repair location and disposal unresolved. |

## Method and implementation order

1. **Define the evidence register (§§3.1–3.2).** Record source ID, revision, locator, exact sentence, scope, trigger, action, exceptions, reviewer and date. Give each extracted rule a stable ID. Tag each fact as documented, observed, assumed or unknown. Require a second reader to check applicability and wording before activation.
2. **Map function to task (§§3.3–3.4).** Use qualitative FMEA to link component, failure mode, local effect and mission consequence. Use MSG-3 reasoning to explain scheduled inspection purposes. Take intervals from applicable instructions. Keep corrective triggers separate. Without fleet exposure data, leave occurrence rates and fleet stock optimisation outside the evaluation.
3. **Freeze reference decisions before testing.** Give a reviewer the sources and case facts without engine outputs. Record and date the expected action, eligibility by provider and site, level, competence, missing evidence, time and citations. Store these answers outside application code. If no independent reviewer is available, label the exercise internal verification.
4. **Build the manual engine (§§3.5–3.7).** Use a versioned JSON evidence register and pure Python functions. For each provider and site, check permission, then competence and resources, then elapsed time. Record knowledge, practical skills, verification ability, formal qualifications, authorisation and supervision separately. Support Yes, No, Unknown and justified Not applicable. Separate the aircraft task from the removed item's eventual disposition.
5. **Build the local web interface (§3.8).** A Python web form can reuse the gateway client after separating it from the desktop chat. Provide case selection, editable facts, missing evidence prompts, a candidate comparison and an exportable decision record. Trace every recommendation from source sentence through confirmed attributes and rule IDs to action, level, competence and time. Run all three cases with the network disconnected.
6. **Add guided conversation with optional images.** Use the existing model at inference time, without training or fine-tuning. Keep the original manual form as a fallback. Obtain permission before transmitting real photos to the gateway and remove metadata and identifying details. Keep unrelated chat history outside this workflow.
7. **Evaluate (§3.9).** Compare frozen references field by field in three live demonstrations. Record discrepancies as evidence, extraction, decision logic or interface errors. Repeat with conflicts, equal times, parallel waits, missing times, no eligible candidate and a faster prohibited candidate. Report counts and traces. Require zero known restriction overrides and a supporting passage for every triggered action before demonstrating.

### Candidate states and timing

| State | Consequence |
|---|---|
| Infeasible | Exclude on a confirmed restriction and record why. |
| Review required | Identify a critical unknown or conflicting applicable evidence. |
| Feasible and available | Resources ready. Compare only supported estimates. |
| Feasible but delayed | Include a known, resolvable wait. |
| Feasible but delayed, time unknown | Retain the option without ranking it. |

Measure from notification to verified return to service. Sum sequential durations. For simultaneous waits use the latest completion time before the next dependent task. Display missing estimates explicitly. If no estimate is supported, show eligible options unranked. If none is eligible, show the reasons. Vary labour duration and supply delay separately. For an optional spares scenario, multiply fleet hours during lead time by assumed faults per hour and mean units per fault. Report expected units with assumptions.

### How the guided conversation works

Use one model and a short Python workflow. The prototype should accept free text, an optional image and an aircraft model. Store each field with its value, origin and confirmation status. Keep model suggestions separate from confirmed facts. Treat uploaded text and images as evidence only. They cannot change the rules.

1. Extract candidate component, reported symptoms, visible observations and uncertainties. Reject invalid fields. Do not accept an action, qualification or maintenance allocation from the model.
2. Look up reviewed clauses by model, revision and component. Ask for clarification if no unique applicable source is established. Show the original passage directly from the register.
3. Let Python identify the next missing condition. Ask one neutral question at a time with an Unknown option. Skip questions already answered. Preserve any applicable urgent warning before continuing. After an unknown answer, explain the evidence gap and allow manual review instead of repeating the question.
4. Show the user a summary for correction. If the user corrects the model or component, discard dependent conclusions and repeat the lookup. Pass confirmed inputs only to the same engine as the form. On model failure, preserve confirmed inputs and switch to manual entry.

The separate desktop chat is a connectivity demonstration. Before integration, test structured field extraction, follow-up turns, invalid responses, corrections and timeouts. A second blind model call is an optional experiment only if it reduces measured errors enough to justify the extra time and cost.

### Primary evaluation without model training

Compare the manual form and guided conversation on identical scripted cases. Have a reviewer specify facts, acceptable questions, required source IDs and expected outcomes in advance. Include an ambiguous symptom, contradictory information, a user correction, a missing qualification and an unavailable API. Repeat each conversation three times as a pilot and report variation separately from the number of distinct cases. Record correct fields, unsupported assertions, missed mandatory questions, unnecessary turns, correct citations, decision agreement and elapsed time. Treat any unsupported authorisation or missed mandatory warning as a blocking failure. Scripted trials assess workflow behaviour. Claims about ease of use require actual user testing.

[Ragas](https://docs.ragas.io/en/latest/concepts/metrics/available_metrics/) is optional evaluation tooling. Use exact source-ID comparisons and rule tests first. If the system generates free-text explanations, compare a sample of [multimodal faithfulness](https://docs.ragas.io/en/latest/concepts/metrics/available_metrics/multi_modal_faithfulness/) judgements with human reviews. Check gateway compatibility and data permissions before running a judge. A supported statement can still omit a critical warning.

### Optional separate photo evaluation

Use consented, independently labelled photographs including clear faults, ambiguous views, harmless lookalikes and out-of-scope items. Keep photos of the same aircraft or event together when separating development and evaluation examples. Compare one pass, two blind passes and manual entry on the same cases. Report correct component identifications, abstentions, disagreements, missed hazards, latency and calls per case. Report false reassurance as hazardous examples labelled clear divided by all labelled hazardous examples. With no suitable photos, demonstrate the interface only and leave accuracy unclaimed.

## Next milestone

Prepare the evidence register, case forms and independent review sheet before coding. Start with case A and its delay crossover. Close the controller evidence gap before case B. Confirm the visual extension and jurisdiction with the supervisor. The existing desktop chat and API tests are infrastructure only. No maintenance decision engine or validation results exist yet.
