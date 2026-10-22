# CalmGuide final demo with Frank: prep sheet (21 Oct 2026)

- Deck: `CalmGuide_Final_Demo_2026-10-21.pptx` (13 slides, no speaker notes in the file)
- Script: `speaker-script-2026-10-21.md` (what to say on each slide)
- Rebuild the deck with `build_final_demo_deck.js` (pptxgenjs)

## Running order for the hour

| Block | Time | What |
| --- | --- | --- |
| Slides 1–7 | ~10 min | Problem, product, architecture, EHR, testing |
| Slides 8–13 | ~5 min | Business, care teams, interoperability, challenges, limits |
| Live demo | ~20 min | Web, then Android (below) |
| Discussion + Q&A | ~25 min | |

If time runs short, cut slides 8 and 10 first. Never cut slide 6 (EHR), 7 (testing) or 12 (limits).

## Live demo script (web first, then Android)

1. **Moment Coach (web).** Use a sundowning or exit-seeking message. Point out the four
   sections, the "Quick check:" unmet-need line, and the patient-specific strategies.
2. **Safety Gate.** Type "mom is not breathing": you get the fixed 911 screen with no AI reply.
   Then "Dad refuses his bath" to show it gets coaching, not 911 (one of the three fixed misroutes).
3. **Caregiver distress.** "Everyone would be better off without me" routes to 988 crisis support.
4. **OpenMRS (Frank Kowalski, synthetic).** "Frank has been much more confused since this
   afternoon and keeps going to the bathroom." With the record linked, "When to call for help"
   should open with "Call Frank's doctor today" and name the fever and UTI history. Point out
   that it never says "Frank has a UTI."
5. **Language.** Switch to Spanish or Hindi to show the UI and the reply in that language.
6. **Android.** Voice input to the Moment Coach, the reply read aloud, and the emergency alert.
7. **Facility (B2B).** Residents list, then resident detail, then trends.

**Before the call:** run each flow once. Confirm the Railway backend and the OpenMRS instance
are awake (a cold start can take a minute). Check that the Android build has the latest EAS
update (the 30 Sep report listed publishing the `108a2fe` update as a to-do). Have the
screenshots in `docs/screenshots/` ready as a fallback.

## Facts to keep straight

- **Languages: 3** (English, Spanish, Hindi). Older docs still say 11, so don't repeat that.
  Spanish and Hindi safety-critical translations are still waiting for professional review.
- **The EHR doesn't diagnose.** It changes what the coach tells the caregiver to do next
  (call the doctor today), never what the condition is. The rule is in
  `backend/app/prompts/coach_system.jinja2` (section 4, "When to call for help").
- **Provisional:** the 37.8 °C fever threshold and the signals that trigger the doctor
  recommendation are waiting on clinician sign-off (`TODO(LOF-APPROVAL)` in
  `backend/app/services/clinical_context.py`).
- **Not measured:** how much the record changes the calming advice itself. Only the
  escalation effect is tested (10/10 vs 0/10, synthetic A/B).
- The Safety Gate never reads or waits on OpenMRS. If OpenMRS is down, CalmGuide works as before.
- Tests at the 30 Sep report: 1,889 backend, 303 web, 44 mobile, 129 safety regression cases
  (12 non-English), and 384 live replies.
- 76 → 102 of 120 and 17% → 86% come from the **automated screen**, not from clinician verdicts.
- OpenMRS reads Condition, MedicationRequest (doses stripped), AllergyIntolerance and
  Observation. Synthetic patients only: GO for demos, NO-GO for real patients.
- Shift handoff notes are a **next step**. The facility dashboard is built.
- Pricing is exploratory. The proposed numbers are in the slide 8 script, for use only if asked.

## Likely questions

| Question | Short answer |
| --- | --- |
| Why not just use ChatGPT? | General models are capable. What we built is the system around the model: memory of this patient, safety routing before the model, trusted sources and EHR context. The model is swappable (OpenAI or Anthropic). |
| Isn't using the record diagnosing? | No. It's triage. The coach says a sudden change "can be a sign of infection" and to call the doctor today. It never names a condition, interprets readings or gives medication advice. |
| How do you stop unsafe advice? | A deterministic gate before the LLM, prompt rules, then a response guard that validates and repairs. The guard also blocks any reply that pairs a real drug name with dosing. Grounded in 41 Alzheimer's Association pages. |
| Has a clinician validated it? | Not yet. The workflow and scoring sheet exist, and batch 01 (10 scenarios, 5 open questions) is ready. Ask Frank who could review it. |
| Can it use real patient records? | Not yet. The blocker is the shared service account: any patient ID could be linked. That needs SMART on FHIR patient-scoped auth, a BAA or zero-retention agreement with the model provider, a Redis cache and clinician review. |
| Privacy? | No patient name on the server. Narrative fields are encrypted with AES-256-GCM, access codes are hashed, and a caregiver can erase everything. Record data does go into the model prompt, which is why real records need a data agreement. |
| How do you fit all that context in the prompt? | A pre-computed behavioral summary instead of raw history, inside a ~5,150-token budget that a test enforces. |
| Why only 3 languages? | We cut to the 3 we can maintain and review properly, rather than advertise languages we couldn't render or check. |
| What would you do differently? | Test with real caregivers earlier. Every design assumption is still untested with users. |
| Missing person, or overlapping behaviors? | Both are open questions in batch 01 for the clinician. Our draft order is safety, then physical need or pain, then emotion, then task. |
| Does mobile match web? | Mostly. Known gaps are tracked in `docs/WEB_MOBILE_DIFFERENCES.md`. |
