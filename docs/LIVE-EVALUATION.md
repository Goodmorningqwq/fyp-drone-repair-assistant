# Guided intake • live development evaluation

18 December 2026 · AAE21 · Configured gateway model gpt-6-luna · medium reasoning requested · store disabled in requests

## Findings

The web application now keeps a compact draft between messages. The model proposes changes to observed fields. Python validates those fields and selects the next relevant question. The operator controls the transfer into the engineering form. Proposals cannot fill site approvals, qualifications, source applicability, evidence conflicts or final confirmation.

| Test | Observed result | Interpretation |
|---|---|---|
| [Original intake](../evaluation/results/intake-pilot.json) | 3/3 first passes and 3/3 paired passes identified the expected component | No additional correct component in this tiny sample. Two replies included unexpected languages. |
| [Initial multi-turn workflow](../evaluation/results/conversation-initial.json) | 6/10 scripted turns passed | One topic selection failure affected four turns in the tubing case. |
| [Revised workflow](../evaluation/results/conversation-results.json) | 10/10 scripted turns passed across five cases | Includes three tubing follow-ups, two controller follow-ups, a battery report, an ambiguous symptom and an unrelated image. |
| Browser to gateway to form | Two live HTTP 200 replies | P100 Pro and cross-model transfer carried over. Source applicability and field permission remained unknown. Confirmation remained unchecked. |
| [Ragas 0.4.4](../evaluation/results/ragas-results.json) | Both expected scores obtained | A claim of four coloured bars scored 1 and an unsupported cracked-propeller claim scored 0 on the same artificial image. |
| Offline engineering checks | 14 unit tests and 15 scenario checks passed | Covers logic and guardrails. Independent review pending. |

The revised run took 3.19–5.84 seconds per turn, median 3.78 seconds, measured inside the Python harness. Nine of ten replies reported zero reasoning tokens. The request parameter is verifiable. The actual upstream model identity and internal reasoning cannot be verified through this gateway.

## Interpretation and limits

The early failure arose because the model treated a suspected component as an unconfirmed diagnosis and left the topic blank. The revised implementation separates topic selection from fault confirmation. A constrained local fallback recognises explicit tubing mentions in straightforward messages. The later result measures the combined system on development scripts reused after the change. It cannot establish an independent accuracy estimate. The two image checks used generated colour charts. No real aircraft photos or manufacturer pages were sent.

Questions are selected from a controlled set in English. The model sees the current message, attached image if present, previous field values and current question. It does not receive the full transcript. The compact state is specific to one reported component at a time. Start a new case for a separate fault. Treat generated acknowledgements as unverified. Check any model or component correction before applying the draft. The manual route remains available.

## Reproduction and next evidence

- See [README](DETAILS.md) for the planner and browser checks. Save a copy of existing result files before rerunning.
- The optional Ragas check uses an isolated environment and the gateway Chat Completions route. Run `uv run --no-project --isolated --python 3.12 --with ragas==0.4.4 python evaluation/ragas_check.py --live`. It checks a known image and two fixed claims. The [Ragas metric](https://docs.ragas.io/en/latest/concepts/metrics/available_metrics/multi_modal_faithfulness/) evaluates support for a claim in context. It cannot verify a maintenance release or detect all omissions. The same gateway serves as judge and intake model.
- These scripts submit requests and may incur charges. The normal application does not require Ragas.
- Use the [independent worksheet](REVIEW.md) with a reviewer who has not seen outputs. Freeze expected decisions before running the cases. For a separate image evaluation, obtain permission and independently labelled examples, including unclear, benign and hazardous observations. Keep one aircraft or incident within one split. Compare observed facts, missed warnings, unsupported facts and abstentions against the reference. No independent review or real-world photographic validation has yet occurred.
