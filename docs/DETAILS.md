# Technical notes

Detailed behaviour and commands for Version 4. Start with the [README](../README.md). Run every command from the top folder.

[V4 matched evaluation](V4-EVALUATION.md) · [Version 3 release and evaluation](V3-EVALUATION.md) · [Live app](http://127.0.0.1:8765/)

**Goal** — complete the seven-stage workflow with reproducible evidence, a working manual route, optional assisted intake and independent evaluation. This is a research prototype. Never use its outputs to authorise maintenance, release an aircraft or infer that an unlisted condition is safe.

## Start

Double-click [Start-FYP.cmd](../Start-FYP.cmd) on Windows with Python 3.11+ and Tk installed. Keep the console open. The planner runs at http://127.0.0.1:8765. Stop with Ctrl+C. The original Open-Chat.cmd launches the separate general chat.

## Farmer chat

Opening index.html checks the loopback server, requests the Windows launcher if needed, then redirects to http://127.0.0.1:8765/. If the browser requires interaction, click Start local server and allow the launcher. Start-FYP.cmd is the direct fallback. The per-user aae21-fyp-chat protocol runs only pythonw.exe and this project's app.py with --serve. It does not run at sign-in. Use PowerShell in this directory to register with `./tools/register-launcher.ps1` or remove with `./tools/register-launcher.ps1 -Uninstall` before moving the folder.

Send a message with Enter or add a line with Shift+Enter. Only the first reply includes the four-step plan. Each reply includes a collapsed service request. Follow-up notes accumulate locally in this tab. The snapshot in each reply includes the latest photo at that point. New case clears the conversation.

AI runs automatically on Send. A photo triggers three parallel inspections and one evidence review. A caption adds a separate text call. The regional inspection receives a mosaic generated locally from the resized photo. Text alone uses two calls. Calls may incur charges. Use permitted material only. The previous photo is not resubmitted on text follow-ups. The chat cannot authorise work.

V4 displays the suggested first contact separately from the provisional repair level. L1 means on-site service, L2 means a specialist workshop and L3 means manufacturer support. The repair level stays pending when evidence is insufficient. These are illustrative FYP categories.

Switch between Chat and Debug in the same window. Your draft, attachment and running checks stay in place. A step list shows where the case is. Usage and final model output arrive after the gateway responds. Reasoning tokens are part of output. No private reasoning text is shown. The server keeps up to 160 recent traces in RAM, accessible for 30 minutes. Generated output can repeat user details. No request headers or input photos are logged.

Choose English or Traditional Chinese in the header. Changing language updates recommendations locally. Technical records and original manual excerpts retain their source language. Expand Service request to copy or print. Debug contains the optional technician review, provider assumptions and trace export. This tab retains the latest case and resized photo in session storage. New case clears the saved case.

The preliminary route uses [fictional provider profiles](../data/providers.json). Matching manual evidence and reported task conditions can trigger a comparison of a mobile team and workshop. Support is a referral only. All permissions, equipment and time inputs are scenario assumptions. Real qualifications and availability are unverified. The separate technical assessment still requires its own checks.

[V3 live test results](../evaluation/results/profiles-live-results.json) cover two public accident images with scripted captions and a text scenario. Captions do not identify the aircraft in the photographs. These tests demonstrate execution only. Run `node evaluation/profiles-live.cjs --live` with Playwright and Chrome to repeat the paid API checks and save separate V4 results.

## Farmer repair guide

After the photo or text check, the chat asks which drone it is (if unknown) and what the farmer can see. A fixed rule in [repairs.json](../data/repairs.json) then states where to take the drone, who should do the work, and whether a small local workshop is suitable. The model only decides which findings are listed first. The farmer confirms the finding. The technician choice described below can then change the place, within fixed limits.

- 16 findings for the P100 Pro and P100, each with a manual quotation and page. T40 and T50 cases go to DJI. Other models get an inspection referral.
- The damage conditions come from the manuals. The repair places are project assumptions. "Care" covers routine operator checks and sits outside L1 to L3.
- Any visible crack goes to a workshop, following the handbook's "free from cracks" wording. No crack length is requested from the farmer.
- Battery cases go to the manufacturer. Low flow alone never leads to tube replacement. Disposal of removed parts stays unresolved.
- `python -m unittest discover tests -p test_repairs.py` checks the rules. `python tests/verify_sources.py` checks the quotations against the PDFs.

## Why this decision

Each answer has a "Why this answer?" section in Chat, and Debug shows the same explanation for the latest answer. It lists the rule that set the next step, which checks flagged each sign, why a sign was or was not accepted, the notes the model recorded, what it was unsure about and the manual pages used. [why.js](../web/why.js) builds it from stored results. The prompts and the number of model calls are unchanged, so the recorded V4 evaluation still applies. Private model reasoning is not shown. `node tests/why-test.cjs` replays the recorded answers.

## Plain-language chat

The answer opens with one instruction and the parts that may be damaged. Details sit in two cards: "Why this answer?" and "Message for the repair shop". The L1 to L3 wording stays in the message and Debug. `WORDS` in [repairs.py](../core/repairs.py) links everyday English and Chinese words to findings without a model call, so vague reports still work if the gateway is down. It only changes which findings are offered first.

## AI follow-up questions

The chat first asks which drone it is, unless that is known. It then asks up to two damage questions written by the model for that case ([questions.py](../core/questions.py), one extra text call each, two if the first reply is rejected). It receives the messages, recorded photo notes and earlier answers, not the photo. Each answer maps to a fixed finding, to "inspect" or to nothing. The server rejects unknown findings and questions that ask someone to touch, open, power or fly the drone. The model never writes repair advice. If a question fails, the fixed list appears. Battery warnings skip the questions. `python -m unittest discover tests -p test_questions.py` uses no live calls.

Questions are stored with the case for each answer path, so Back and page refresh do not ask the model again. A new message can lead to new questions.

## Technician choice

[dispatch.py](../core/dispatch.py) assigns a person from the fictional [index](../data/technicians.json) once the damage is settled. Rules check, in order, whether the person may work alone, has current type training (and control-link training for antennas), can work where the job is needed (complex jobs need a CCAR-145 approved workshop), and has the skill and software. The model then picks one of the remaining people and gives reasons from a list of checked facts. Only "severe" is its own judgement. An unknown person or an untrue reason is rejected, with one retry. The model also gives one checked reason for each person it did not choose. `/screen` returns the rule result at once, so the chat can show each check while the model compares the people who passed. If the model fails, the shortest wait is used, or base maintenance when several parts may be damaged. Battery warnings and operator care skip this step. L1 is shown for a farm visit and L2 for base maintenance.

`python -m unittest discover tests -p test_dispatch.py` uses no live calls. `python evaluation/dispatch_pilot.py --live` repeats the 14 written cases and replaces the [saved results](../evaluation/results/dispatch-results.json).

## Cross-check in Debug

Debug starts with a table of what each photo check found and whether the final review agreed. It is built from the case saved in the browser, so it remains after the live call records expire (30 minutes or a restart). All checks use the same model, so agreement is not proof.

## Photo subject check

Before the damage checks, one extra AI call ([subject.py](../core/subject.py)) decides whether the photo shows a farm drone or one of its parts. A plane, helicopter or unrelated object stops the case, and the farmer can continue anyway. An unclear answer or a failed call never stops a case, nor does a message that mentions a battery. The damage prompts are unchanged. The recorded V4 photo evaluation ran before this check existed.

## When no damage is found

If every check finishes, at least two can see the photo and none flags anything, Chat says "The AI found no damage in this photo" and asks the operator to check the drone before flying. It never says the drone is safe. If the farmer also wrote a message, the headline stays "Don't fly yet". In a single run on eight photos judged undamaged by eye ([results](../evaluation/results/good-condition-results.json)), six had no flag and two whole drones with folded blades were flagged.

The advice appears as soon as an answer settles the damage, or after the second question. An unclear case goes to inspection. No typing is needed. Debug starts with a step list ([progress.js](../web/progress.js)) drawn from the same state as Chat: what was sent, the drone check, the damage check, the drone model, the damage answers, the manual page and the answer. `node tests/progress-test.cjs` checks it without a browser.

The text drawing of a drone comes from [drone.js](../web/drone.js). It lights up the type of part that may be damaged, not its position, and it never affects the advice. To remove it, delete the `drone.js` script line in [index.html](../web/index.html); the chat works the same without it.

## Technician review

Open Technician review at /technician for the separate rule-based workflow. The technician enters case information from the service request and inspection. The technician checks the attached report before selecting a component. The research JSON contains the inputs, applied AI proposal if present, policy profile, manual reference and decision trace. It is for auditing and analysis.

The execution wrapper requires a selected maintenance basis, review ID, applicability explanation, explicit reviewer check and current rule and register IDs. It checks the applicable manual hash and requires handoff issues to be reviewed. Selected mainland China profiles retrieve the relevant CCAR-92 reference and require a reference to 92.619. The complex medium/large profile also checks organisational approval. Other frameworks need manual review. These checks cannot authenticate a technician or determine legal currency.

Add a photo, text or both. Include the aircraft model when known. Confirm gateway use and press **Analyse report**. One submission produces an editable draft. The browser sends only this message and a resized copy of the current attachment. There is no automatic follow-up conversation. An image alone can suggest a component but cannot populate the aircraft, defect or provider authority.

The four rows show progress. A spinning ring means working or queued, an amber dot requests input, an empty ring waits for a previous stage and a tick records completion. Completion can mean a review outcome. It never means the aircraft is cleared.

Check the prefilled entries and manual passage, select the missing information and leave uncertain facts as Unknown. The optional provider panel contains readiness and elapsed time inputs. Check the confirmation box to see the assessment. Editing inputs clears confirmation. A P100 battery hazard takes priority. Use **New case** before assessing another aircraft. Use **Enter manually** to stay offline. Select a component and **Load example** for fictional data. Test the tubing example with field supply delays of 1 and 5 hours. The experiment assumes independent site authorisation.

## Progress and evidence

| Stage | Implemented | Further evidence needed |
|---|---|---|
| 1. OEM knowledge base | Six manuals with SHA-256 and excerpt checks. 14 P100 family cases and three additional model guidance records. See [oem.json](../data/oem.json). | Separate reviewer, edition currency and case applicability |
| 2. Decision engine | Five candidate states, gates, parallel waits, tie policy, evidence conflicts and referral | Confirm assumptions for each provider and jurisdiction |
| 3. Web interface | Offline manual route, linked local sources, 14 scenarios, editable inputs and JSON export | Observed usability with real operators |
| 4. Guided intake | Case memory, mixed photo and text, correction and technician handoff | Broader unseen cases and usability |
| 5. Photos | [Eight benchmark views and a separate browser case](V3-EVALUATION.md) | Independently labelled aircraft photographs |
| 6. Verification | 89 unit tests, browser checks, offline handoff test and [independent worksheet](REVIEW.md) | Independent reference answers and discrepancy log |
| 7. Comparison | [15 engineering scenarios](../evaluation/results/development.csv) and [Version 3 comparison](../evaluation/results/v3-results.json) | Independent evaluation on held-out cases |

## Source audit • 18 December 2026

The [register](../data/oem.json) contains the public mirror URLs and edition hashes. The local copies are retained for research. Do not redistribute the manuals with a public release.

- [P100 Pro, AU V1.0 EN](../sources/pro.pdf#page=167), pp. 12, 166–167 and 170. The airframe table identifies tubing without specifying every line. Verify component identity. Do not apply this condition to all low-flow reports or infer independent repair privileges. A mobile authorised provider is a hypothetical scenario.
- [XAG service manual v3.0](../sources/service.pdf#page=606), printed 14-55. Read the X4 PRO section in full. The example refers to V100 although the listed applicability mentions P100/V50 and P100 Pro. Require confirmation of the cross-model condition and target configuration. A new or same-model replacement outside this narrow case goes to review. No automatic workshop mandate.
- [P100 v1.0 EN](../sources/p100.pdf#page=18), printed p. 15. The downloaded file matched the existing local copy byte for byte. Stop-use and service contact are independent of cost or time. No disposal or repair-level inference.
- [CCAR-92, article 92.619](https://xxgk.mot.gov.cn/2020/gz/202401/t20240103_3980656.html) was checked for the distinction between type training and organisational approval. This prototype does not determine jurisdiction, category, complexity, legal applicability or release authority. These require external assessment. The Australian handbook and Chinese regulation are not automatically combined. No rules rely on the unverified group standard [26].

The five statuses, site comparison, tie preference, timing assumptions and competence checklist are research design choices. The rule IDs identify OEM conditions. They do not confer permission. The register is limited to the listed findings.

### Expanded register

- P100 Pro inspection pathways cover the airframe arm, motor bracket and tail frame beam (p. 166), propeller and clamp (p. 169), pump housing, nozzle disc and extension rod (p. 170). Page 12 warns against independent repairs. These cases stop at review.
- P100 propeller inspection uses printed p. 25. The battery case also links printed p. 26. The hose connector and sprinkler procedures use the service manual's P100 schedule at printed pp. 15-4 to 15-6, PDF pp. 626–628. The aircraft and exact condition must be checked. No P100 Pro cross-application.
- OEM quotations and page links are separate from the project's proposed competence, timing and effect descriptions. The source test checks matches against the retained editions. It cannot establish edition currency, regulatory authority or field applicability.

## Reproduce

- Run `python evaluation/v3_pilot.py` for offline scoring. The --live flag with Pillow installed resumes the eight-view comparison from existing results. Archive and rename v3-results.json before starting a fresh run. A complete run uses 24 gateway calls. Run `node evaluation/v3-live.cjs --live` for the additional six-call browser pilot with scripted notes and a public photo. Run `node tests/farm-test.cjs` to exercise the farmer interface using recorded data. See V3-EVALUATION.md for limitations. Earlier pilots below are legacy comparisons.

- Run `python -m unittest discover tests` and `python evaluation/pilot.py` offline. The latter regenerates development.csv. Expected outcomes were prepared by the implementer.
- Run `python tests/verify_sources.py` with pypdfium2 installed to check the PDF hashes and excerpts after whitespace normalisation. The app itself uses the Python standard library and plain HTML/CSS/JavaScript.
- With the server running, Chrome installed and Playwright on the Node module path, run `node tests/browser-test.cjs`. The image test intercepts the API route. No manual is submitted.
- Optional `python evaluation/pilot.py --live` sends six synthetic text requests using the existing gateway key and medium reasoning. Charges may apply. It records two separate passes for each example in intake-pilot.json. Agreement may reflect shared errors. Never use these three labels to estimate fleet performance.
- Keep .env private. Run behind loopback only. The planner has no persistent database of user sessions. Avoid sharing this folder wholesale.
- Run `python evaluation/conversation_pilot.py --live` for ten synthetic messages in five cases using the legacy conversation test harness. Run `node evaluation/live-browser.cjs --live` against the running planner for one live submission. Charges may apply. The scripts overwrite results on repeat runs, so archive prior results first.
See the previous [live evaluation](LIVE-EVALUATION.md) for the reported results, limitations and optional Ragas check.
