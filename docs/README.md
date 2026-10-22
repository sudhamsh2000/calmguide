# CalmGuide documentation

Everything under `docs/`, grouped by what you would come here to do. Start with the
repo-root [README](../README.md) for setup and [ARCHITECTURE.md](../ARCHITECTURE.md) for
how the system fits together.

Dated documents (weekly reports, audits, sprint reports) are snapshots: they describe
the repo on the date in their name and are not kept up to date afterwards. The
"living" documents below are the ones to trust for current behaviour.

## Final deliverables (October 2026)

| Document | What it is |
|---|---|
| [CalmGuide_Final_Project_Report_2026-09-30.pdf](CalmGuide_Final_Project_Report_2026-09-30.pdf) | Final project report (PDF of the 30 Sep report below) |
| [WEEKLY_REPORT_2026-09-30.md](WEEKLY_REPORT_2026-09-30.md) | Final sprint report: clinician workflow, validation results, Safety Gate fixes, OpenMRS recommendation, test results |
| [presentation/speaker-script-2026-10-21.md](presentation/speaker-script-2026-10-21.md) | Slide-by-slide script for the 21 Oct final demo |
| [presentation/final-demo-prep-2026-10-21.md](presentation/final-demo-prep-2026-10-21.md) | Running order, live demo script, pre-call checklist and facts to keep straight |
| [presentation/build_final_demo_deck.js](presentation/build_final_demo_deck.js) | Generates the 13-slide final demo deck (pptxgenjs). See [Rebuilding the deck](#rebuilding-the-final-demo-deck) |
| [screenshots/](screenshots/) | 12 product screenshots (web, mobile, facility) on demo data, taken before production was shut down |
| [learning-patterns.md](learning-patterns.md) | Retrospective covering the whole build: what worked, what didn't, what we'd repeat |
| [learning-patterns.md](learning-patterns.md) | Retrospective: what the project learned across the whole build, with the evidence for each lesson and a checklist for the next project |
| [InteroperabilityNexus_CalmGuide_NABC_Presentation.pptx](InteroperabilityNexus_CalmGuide_NABC_Presentation.pptx) | NABC (Need, Approach, Benefits, Competition) presentation |

## Running and deploying

| Document | What it is |
|---|---|
| [../README.md](../README.md#local-setup) | Local setup (Docker or by hand), configuration, common tasks, tests |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production topology (Vercel, Railway, OpenMRS, EAS), every variable, redeploy steps and the 2026-10-22 decommission record |
| [../mobile/README.md](../mobile/README.md) | Expo setup and local APK builds |
| [mobile-launch-checklist.md](mobile-launch-checklist.md) | Store submission checklist for Google Play and the App Store |

## Product

| Document | What it is |
|---|---|
| [product-guide.md](product-guide.md) | What the product does and for whom: features, safety rules, languages, privacy, pricing tiers |
| [prd.md](prd.md) | Product requirements, mapped to the code that implements each one |
| [WEB_MOBILE_DIFFERENCES.md](WEB_MOBILE_DIFFERENCES.md) | Where web and mobile still differ, plus the ordered future-work list (**living**) |
| [DEFERRED.md](DEFERRED.md) | Features designed but deliberately not built, why, and when to build them (**living**) |
| [demo-data.md](demo-data.md) | Fictional demo profiles, facility, staff and access codes created by `backend/scripts/seed_demo.py` |

## Architecture and design

| Document | What it is |
|---|---|
| [../ARCHITECTURE.md](../ARCHITECTURE.md) | Data flow for every subsystem: Moment Coach, OpenMRS, RAG, schema, privacy, encryption, i18n, mobile, deployment (**living**) |
| [domain-catalog.md](domain-catalog.md) | Every domain entity, its fields and relationships |
| [memory-graph-design.md](memory-graph-design.md) | Behavioural memory (incidents, insights, dossiers), cascading deletion, retention |
| [knowledge-graph-design.md](knowledge-graph-design.md) | The RAG corpus as a knowledge graph: sources, chunks, retrieval scoring |
| [edge-cases-incident-memory-system.md](edge-cases-incident-memory-system.md) | Incident-memory edge cases, each paired with its safeguard |
| [mermaid/](mermaid/) | Twelve Mermaid diagrams (user flows, backend, ERD, safety, RAG, i18n…). See the note below |

**About `mermaid/`:** these diagrams date from July 2026. `i18n-multilingual.mmd` was
redrawn for the three-language scope; the others still show the July structure and
predate Safety Gate v2 and the OpenMRS link. Where they disagree with
`ARCHITECTURE.md`, `ARCHITECTURE.md` is right.

## Safety

| Document | What it is |
|---|---|
| [SAFETY_ARCHITECTURE.md](SAFETY_ARCHITECTURE.md) | The two-layer safety gate, red-team harness, known gaps and open clinical questions (**living**) |
| [SAFETY_GATE_V2_PLAN.md](SAFETY_GATE_V2_PLAN.md) | Design of Safety Gate v2: structured decisions, categories, safety-first routing |
| [SAFETY_REGRESSION_DATASET.md](SAFETY_REGRESSION_DATASET.md) | The fixed 129-case regression corpus and why it is never regenerated |
| [CalmGuide_Safety_Gate_v2_Sprint_Report.pdf](CalmGuide_Safety_Gate_v2_Sprint_Report.pdf) | Sprint report for the Safety Gate v2 work |
| [incident-response-runbook.md](incident-response-runbook.md) | What to do if a user reports harm or distress after using the AI |

## Clinical evaluation

| Document | What it is |
|---|---|
| [clinical-evaluation/CLINICIAN_VERIFICATION_WORKFLOW.md](clinical-evaluation/CLINICIAN_VERIFICATION_WORKFLOW.md) | How clinicians verify team-drafted scenarios (approve / approve with edits / reject) |
| [clinical-evaluation/EVALUATION_FRAMEWORK.md](clinical-evaluation/EVALUATION_FRAMEWORK.md) | Five pass/fail safety checks and ten quality dimensions for scoring a coach reply |
| [clinical-evaluation/VALIDATION_RESULTS_2026-09-30.md](clinical-evaluation/VALIDATION_RESULTS_2026-09-30.md) | Results of four live validation runs (384 replies) |
| [clinical-evaluation/OPENMRS_RECOMMENDATION.md](clinical-evaluation/OPENMRS_RECOMMENDATION.md) | GO for demos on synthetic patients, NO-GO for real records, and the four conditions before that changes |
| [clinical-evaluation/batches/](clinical-evaluation/batches/) | Batch 01: the source JSON and the rendered clinician packet |
| [clinical-evaluation/runs/](clinical-evaluation/runs/) | Raw replies, scores and the blind clinician sample from each run, plus the OpenMRS A/B |

How to produce these is in the root README under
[Clinical evaluation](../README.md#clinical-evaluation).

## Audits and reports (snapshots)

| Document | Date |
|---|---|
| [AUDIT.md](AUDIT.md) | Running audit log, newest first: tests, type checks, CVEs, incidents (2 Sep – 9 Sep) |
| [CALMGUIDE_E2E_AUDIT_2026_09.md](CALMGUIDE_E2E_AUDIT_2026_09.md) | Independent end-to-end audit of the Safety Gate v2 sprint (Sep) |
| [WEEKLY_REPORT_2026-09-24.md](WEEKLY_REPORT_2026-09-24.md) · [PDF](CalmGuide_Weekly_Report_2026-09-24.pdf) | Weekly report, 24 Sep |
| [MILESTONE_3_REPORT.md](MILESTONE_3_REPORT.md) · [PDF](MILESTONE_3_REPORT.pdf) | Milestone 3: infrastructure migration, voice/UX, testing |
| [CalmGuide-Development-Report-2026-09-01.pdf](CalmGuide-Development-Report-2026-09-01.pdf) | Development report, 1 Sep |
| [feature-audit-2026-09-01.md](feature-audit-2026-09-01.md) | Feature QA and cleanup pass, 1 Sep |
| [CalmGuide_Architecture_Overview.pdf](CalmGuide_Architecture_Overview.pdf) | Architecture overview (PDF) |
| [ui-ux-audit-2026-04-28.md](ui-ux-audit-2026-04-28.md) | UI/UX audit, 28 Apr |
| [CalmGuide_Team_Status_2026-04-14.docx](CalmGuide_Team_Status_2026-04-14.docx) | Team status, 14 Apr |

## Research

| Document | What it is |
|---|---|
| [research-incident-memory-system.md](research-incident-memory-system.md) | Research behind the incident memory system |
| [research-b2b-facility-operations.md](research-b2b-facility-operations.md) | Research on care-facility operations for the B2B portal |
| [notebooklm/](notebooklm/) | Source pack for a NotebookLM architecture video; start with `00_README_upload_guide_and_prompt.md` |
| [presentation/final-presentation-slides.md](presentation/final-presentation-slides.md) | Earlier presentation plan, superseded by the 21 Oct script |

## Rebuilding the final demo deck

The deck itself is not committed; it is generated. The script uses
[pptxgenjs](https://gitbrent.github.io/PptxGenJS/) and a theme helper whose
directory is given by `PPTX_SKILL`:

```bash
npm install pptxgenjs react react-dom sharp react-icons
PPTX_SKILL=/path/to/pptx-skill node docs/presentation/build_final_demo_deck.js
```

It writes `docs/presentation/CalmGuide_Final_Demo_2026-10-21.pptx` and reads its
images from `docs/screenshots/`.
