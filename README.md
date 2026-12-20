# Agricultural Drone Repair Assistant

A decision-support prototype that helps farmers decide what to do when an agricultural drone is damaged. The farmer sends a photo, a message or both. The system suggests which parts may be damaged, asks short follow-up questions, and recommends the next step and an appropriate level of repair.

Final-year project, AAE21.

> **Research prototype.** It does not diagnose damage, authorise maintenance or confirm that an aircraft is safe to fly.

<p align="center">
  <img src="docs/images/chat.png" alt="Chat comparing fictional technicians, with suitable people ticked and the chosen person highlighted" width="720">
</p>

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Repair levels](#repair-levels)
- [Technician index](#technician-index)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Evaluation](#evaluation)
- [Limitations](#limitations)
- [Documentation](#documentation)
- [Materials not included](#materials-not-included)

## Features

- **Photo and text reports** in English and Traditional Chinese.
- **Cross-checked photo analysis.** Three separate visual checks are followed by a final review.
- **Follow-up questions written for each case,** answered by tapping a button.
- **Rule-based repair advice.** The AI model does not write the advice.
- **Technician matching (demonstration).** Fixed rules based on CCAR-92 remove anyone who is not qualified. The AI model then chooses between a farm visit and base maintenance from the people who remain.
- **Traceable answers.** Each repair rule links to a passage and page in the manufacturer's manual.
- **Battery safety rule.** Reports of a damaged battery lead directly to advice to stop using it and contact the manufacturer.
- **Debug view** showing each step, what every check found and why the recommendation was made.

## How it works

```mermaid
flowchart TD
    A[Farmer sends a photo or message] --> B{Farm drone in the photo?}
    B -- No --> X[Stop and explain]
    B -- Yes or unclear --> C[Three visual checks and a final review]
    C --> D[Farmer confirms the drone model]
    D --> E[Up to two questions about the damage]
    E --> F[Fixed rules matched to manual pages]
    F --> H[Rules remove unqualified technicians]
    H --> I[AI model picks a person]
    I --> G[Next step and level of repair]
```

| Task | Carried out by |
|---|---|
| Suggest parts that may be damaged | AI model |
| Write the follow-up questions | AI model, checked by the software |
| Confirm the damage | Farmer |
| Select the advice and the places allowed | Fixed rules |
| Choose a technician from those who qualify | AI model, checked by the software |

A text-only report skips the photo checks. A battery warning skips the questions and the technician choice.

## Repair levels

| Level | Where the work is done |
|---|---|
| Operator care | At the farm, by the operator. Cleaning and basic checks only. |
| L1 | At the farm, by a trained technician |
| L2 | At a repair workshop, with an authorised provider first |
| L3 | By the manufacturer or its service centre |

The guide holds 16 findings for the XAG P100 and P100 Pro. Reports for the DJI Agras T40 and T50 are referred to the manufacturer or an authorised dealer. Other models are referred for inspection.

## Technician index

The index in [data/technicians.json](data/technicians.json) is **fictional**. It shows how the system could work if manufacturers shared information about their technicians. No manufacturer takes part in this project, and nobody is contacted or booked.

The checks follow the mainland China rules for medium drones (over 25 kg, up to 150 kg):

| Work | Requirement in [CCAR-92, 92.619(c)](https://xxgk.mot.gov.cn/2020/gz/202401/t20240103_3980656.html) |
|---|---|
| Non-complex | Type training recommended by the manufacturer. A CCAR-66 licence also counts. |
| Complex | An organisation with the relevant CCAR-145 approval |
| Control link | Special training |

The project is stricter than the regulation: CCAR-66 licence holders must also have the type training. The regulation does not classify individual repairs, so treating base jobs as complex is a project assumption. HKAR-66 licences are shown as background only, because neither CCAR-92 nor Hong Kong's [AC-014](https://www.cad.gov.hk/documents/AC-014.pdf) names them as a drone qualification.

## Getting started

**Requirements:** Windows, Python 3.11 or later, and access to an AI service that supports the Responses API with image input. The application uses only the Python standard library.

1. Clone the repository.

   ```
   git clone https://github.com/Goodmorningqwq/fyp-drone-repair-assistant.git
   cd fyp-drone-repair-assistant
   ```

2. Copy `.env.example` to `.env` and enter your own key and service address. The model name is set in [core/verify_api.py](core/verify_api.py).

3. Add the manufacturer manuals to a `sources/` folder. The file names, origins and checksums are listed in [data/oem.json](data/oem.json). Repair rules stay disabled until the matching manual is present and unchanged.

4. Start the application.

   ```
   python app.py --open
   ```

   On Windows, you can also double-click `Start-FYP.cmd`.

The application runs at http://127.0.0.1:8765 and accepts connections from the same computer only. Photos and messages are sent to the configured AI service, which may charge for use.

### Put it online (optional)

`Deploy-Vercel.cmd` publishes the application to your own Vercel account. It asks you to sign in and choose an access code, then stores the key, service address and code as Vercel secrets. Node.js is required.

- Visitors can open the page, but the AI and repair advice work only after the access code is entered.
- The project is connected to GitHub, so each push to `main` updates the website.
- Online limits: 40 AI requests per visitor in 10 minutes, 300 per day in total and 8 wrong codes in 10 minutes. The application keeps these counts in memory per server, so they are a brake, not an exact quota. The project's own site also has two Vercel Firewall rules (40 AI requests and 10 code attempts per visitor in 10 minutes). These are set in the Vercel account, not in this repository. Set a spending cap with the AI service as well.
- The manuals are not uploaded. Links open the publisher's copy, and passages are checked with `tests/verify_sources.py` before release.
- Live progress and model activity in Debug are kept in memory, so they may be incomplete online.

## Project structure

| Path | Contents |
|---|---|
| [app.py](app.py) | Local web server and entry point |
| [api/](api) | Entry point for the online version |
| [public/](public) | File telling search engines to skip the online version |
| [core/](core) | Photo checks, follow-up questions, repair rules, technician choice and provider comparison |
| [web/](web) | Chat, Debug and technician pages |
| [data/](data) | Manual references, repair rules, example providers and the fictional technician index |
| [tests/](tests) | Automated tests |
| [evaluation/](evaluation) | Study scripts and recorded [results](evaluation/results) |
| [docs/](docs) | Technical notes and evaluation reports |
| [tools/](tools) | Optional Windows helpers |

## Testing

```
python -m unittest discover tests
node tests/progress-test.cjs
node tests/why-test.cjs
```

These commands make no AI calls. The suite has 89 unit tests. Some of them need the manuals and fail without them. Browser tests also need the running application, Chrome and Playwright. See the [technical notes](docs/DETAILS.md#reproduce).

## Evaluation

| Study | Result |
|---|---|
| Maintenance rules, 15 development scenarios | All 15 matched the expected outcome |
| Photo checks, two documented accidents, first run | 1 of 4 reported damage categories flagged for inspection and none accepted |
| Photo checks, same accidents, repeat run | 3 of 4 flagged for inspection and none accepted |
| Technician choice, 14 written cases | A qualified person in all 14, and the expected place in all 13 that had one |
| Eight photos with no visible damage | 6 produced no flag and 2 produced a false warning |

The scenarios, rules and technician cases were written by the same project, so those results show only that the system behaves as intended. The photo samples are too small to estimate accuracy. Methods and full results are in the [evaluation report](docs/V4-EVALUATION.md).

## Limitations

- The photo checks can miss damage and can raise false warnings, including for folded propeller blades.
- All checks use the same AI model, so agreement between them is not independent confirmation.
- Repair locations are project assumptions. The manuals do not assign these findings to repair levels.
- Provider profiles, technicians and time estimates are fictional or illustrative.
- The system has not been tested with farmers or in field service.

## Documentation

| Document | Contents |
|---|---|
| [Technical notes](docs/DETAILS.md) | Detailed behaviour, sources and commands |
| [V4 evaluation](docs/V4-EVALUATION.md) | Current photo workflow compared with the previous version |
| [V3 evaluation](docs/V3-EVALUATION.md) | Previous version |
| [Verification audit](docs/VERIFICATION-AUDIT.md) | Error analysis |
| [Review worksheet](docs/REVIEW.md) | Form for an independent reviewer |

## Materials not included

Manufacturer manuals and test photos belong to their owners and are not redistributed. The API key and service address are private. Documentation links that begin with `sources/` work only after these files are added locally.

No licence has been granted for reuse of this repository.
