# CalmGuide final demo: speaker script

For the deck `CalmGuide_Final_Demo_2026-10-21.pptx`. About 15 minutes of slides, then the live demo. Bracketed lines are stage directions; don't read them aloud.

## Slide 1: Title

[30 sec]

Good morning, Frank. Thanks for making time for this.

CalmGuide is an AI-supported platform for dementia caregivers, built for the difficult moments. It gives practical guidance right now, and it learns what works for that individual over time.

Here's the plan for the hour: about fourteen minutes of slides, then a live demo on the web and on Android, and then the rest of the time for your questions and discussion.

## Slide 2: NABC

[1.5 min]

Let me start with two caregivers.

A daughter at home is facing a difficult behavior at ten at night. A professional caregiver is starting an evening shift. She knows dementia care well, but she doesn't know what worked for Frank this morning.

They have the same problem: they need the right information for this person, at this moment.

[Need] Families face these moments with no one on hand. Professionals know dementia, but not the individual. And what works for a patient gets lost between people and between shifts.

[Approach] CalmGuide doesn't just answer a question. It combines a Moment Coach, trusted dementia guidance, the patient's own context and behavioral memory, safety routing, and optional clinical context.

[Benefits] Help in the moment, continuity over time, and safer escalation when coaching isn't enough.

[Competition] Generic AI assistants, static guides, training resources and care-management systems each cover a piece of this. None of them puts it together for one person in one moment.

[Read slowly] CalmGuide turns general dementia-care knowledge into guidance for this person, in this situation, at this moment.

## Slide 3: Why CalmGuide instead of a general AI assistant?

[45 sec, keep it short]

The obvious question is: why not just use a general AI assistant?

General-purpose models are very capable. Our question wasn't whether we could build a smarter model. It was whether we could build the system around the model that dementia caregiving needs.

Three differences. CalmGuide uses this patient's profile and history. Safety screening happens before the model runs, so an emergency never depends on how the model reads a message. And CalmGuide brings in the behavioral and clinical context itself, so a stressed caregiver doesn't have to type it in.

The language model is one component. The product is the safety, memory, context and caregiver workflow around it.

## Slide 4: From prototype to integrated platform

[1 min]

Here's how we got here. Each stage solved a weakness we found in the previous version.

[Phase 1] Our first assistant gave free-form answers, and those are hard to act on in a crisis. So the Moment Coach got a fixed structure: what to do right now, why it's happening, what not to do, and when to call for help.

[Phase 2] The answers were still generic, and they forgot the person. So we grounded them in Alzheimer's Association content and added behavioral memory.

[Phase 3] Safety couldn't depend on the model, so we built a deterministic Safety Gate and rebuilt it this autumn. And caregivers needed this on their phones, so we have both web and Android.

[Phase 4] Behavioral data alone has no clinical context and no clinical review. So we added a clinician evaluation workflow and the OpenMRS link, and deployed it.

I'm calling it an integrated platform, not a production system, because real-patient authorization and clinical validation are still open. I'll come back to that at the end.

## Slide 5: Safety first, then context, then the model

[2 min]

The technical question became: how do we use an LLM without making it responsible for everything?

[Point to the left] A caregiver types or speaks, and we load the patient's context.

[Point to the Safety Gate] Then the Safety Gate runs first. It's deterministic: rules, not the model.

[Point to the top lane] If the message is high risk, like a medical emergency or a caregiver at risk of self-harm, the caregiver gets a fixed screen with the right number, 911 or 988, and nothing else runs. No retrieval, no record, no model.

[Point to the bottom lane] If it's a normal coaching moment, we gather behavioral memory, trusted guidance and, when the profile is linked, the clinical record. The model writes the reply, and a response guard checks it, repairing it if needed, before the caregiver sees it. Feedback and logged incidents flow back into memory for next time.

The most important architectural decision is that emergency routing doesn't depend on the language model. Safety happens first.

[Only if asked: the prompt has a budget of about 5,150 tokens, and if OpenMRS is slow or down, the coach just answers without it.]

## Slide 6: It doesn't diagnose. It knows when to call the doctor.

[2.5 min]

This is the part I most want you to see, because it's easy to misunderstand.

CalmGuide doesn't diagnose. It uses what the care team already recorded, so a caregiver knows when a "behavior" might actually be a medical change worth a call to the doctor.

[Point to the quote] Say a caregiver writes at 3 AM that Frank is suddenly much more confused and keeps going to the bathroom.

[Without the record] The coach treats this as dementia behavior: calming strategies, and generic warning signs like "if this lasts more than thirty minutes."

[With the record] With Frank's OpenMRS record linked, the coach can see a fever yesterday, a history of recurrent urine infections, and urinary frequency recorded the day before. So its "when to call for help" section opens with "Call Frank's doctor today," and it names those facts.

That's triage, not diagnosis. It never says "Frank has a UTI." It says a sudden change like this can be a sign of infection, which is what a good nurse friend would say. That matters, because sudden confusion in dementia is often a treatable problem, like an infection, dehydration or pain, and caregivers often mistake it for the disease getting worse.

[Point to the A/B card] We tested this on a synthetic patient. With the record, ten out of ten replies opened with "Call Frank's doctor today." Without it, zero out of ten.

[Bottom row] The record also helps in other ways, still without diagnosing. Because the coach knows the real drug names, the response guard blocks any reply that pairs one of them with dosing, like "give him an extra donepezil." The caregiver doesn't have to retype the history. And conditions and readings inform the reply without being read back. To be honest, we haven't measured how much the record changes the calming advice itself. The escalation path is where the effect is clear and tested.

By design, the Safety Gate never reads or waits on OpenMRS, so emergencies are handled the same way with or without it. And if OpenMRS is down, CalmGuide works exactly as before.

Two caveats. The 37.8 °C fever threshold and the signals that trigger the doctor recommendation are provisional; they're waiting on clinician sign-off. And this runs on synthetic patients only. Real records need patient-scoped authorization first.

## Slide 7: What testing actually caught

[2 min, don't rush]

[Gesture at the top row] We have broad test coverage. But the numbers aren't the point.

The point is that testing caught behaviors that would have been unacceptable in real use.

We ran 384 live AI replies across 40 caregiver scenarios, and it found three routing errors in our Safety Gate.

[1] "I can't get him to eat anything" was read as a fall.

[2] A parent refusing a bath was sent to the emergency screen. That would frighten a caregiver over a routine moment.

[3] And the dangerous one. A caregiver saying "everyone would be better off without me," which is passive suicidal ideation, was treated as routine. Now it routes to 988 crisis support.

All three are fixed and locked in as permanent regression cases.

[Right side] On quality: replies that name the likely unmet need, like needing the toilet, thirst, pain or temperature, went from 17 percent to 86 percent. Replies passing our automated readiness screen went from 76 to 102 out of 120.

I want to be clear: this automated evaluation isn't clinical validation. Clinician review is still pending.

## Slide 8: Two paths to sustainability

[45 sec]

How this sustains itself: there are two paths, using the same engine.

Families on a subscription. Care organizations on a per-resident SaaS model. The organization side is where memory and continuity matter most, because staff turnover and shift changes are exactly where knowledge gets lost.

Pricing is exploratory; we haven't tested it with customers.

CalmGuide supports families between professional-care visits. It doesn't replace professionals.

[Only if asked for numbers, all proposed: families get a free trial, Plus at about $14.99 a month and a Family plan at about $24.99. Organizations get a pilot at about $500 to $1,000 a month per location, then about $20 to $30 per active resident per month, and enterprise pricing is custom.]

## Slide 9: CalmGuide for professional care teams

[1 min]

Here's what that looks like in a care team.

[Left card] In the morning, a caregiver logs that Frank resisted bathing, and that music and waiting ten minutes helped.

[Middle card] CalmGuide stores the incident, what was tried and the outcome in Frank's behavioral memory.

[Right card] In the evening, a different caregiver sees that bathing resistance happened and what helped.

When the caregiver changes, what we know about the patient shouldn't disappear.

[Bottom row] To be clear about what exists: the facility dashboard is built, with residents and assignments, incidents and trends, and an audit log. That screenshot is real, with demo data. What's next is an automatically generated handoff note. Today, the evening caregiver gets this by reading the incident history.

## Slide 10: CalmGuide complements the EHR

[45 sec]

Where CalmGuide sits among existing systems.

[Left] Clinical systems hold the medical record. Today we read conditions, medications, allergies and vitals over FHIR, read-only.

[Middle] CalmGuide holds what no EHR holds: the behavioral layer, meaning incidents, triggers, calming strategies and what helped.

[Right] Care teams are where it goes next: handoff and behavioral summaries, reports, and eventually FHIR-compatible exchange. That's all future work.

CalmGuide complements the EHR rather than replacing it. The EHR tells us what happened medically. CalmGuide remembers what happened behaviorally, and what helped.

[If asked about privacy: no patient name is stored on the server, narrative fields are encrypted with AES-256-GCM, access codes are hashed, and a caregiver can erase everything.]

## Slide 11: Four hard problems, and how we solved them

[1 min]

Four hard problems we ran into.

[Safety] Errors in both directions: false alarms and missed crises. We solved it with the Safety Gate plus regression testing built from real misroutes.

[Reliable output] LLM replies vary. We fixed the response format and validate every reply.

[Context] Dumping a patient's whole history overloads the prompt, so we use a pre-computed behavioral summary instead.

[Healthcare integration] Clinical context must never slow down an emergency. The record is fetched in parallel, and the Safety Gate never waits on it.

What we learned: healthcare AI isn't only a model problem. It's a safety, context, validation and workflow problem.

[If asked about decisions: we use trusted sources, not the open web; clinicians verify content rather than author it; EHR demos use synthetic patients; and there's no diagnosis and no dosing.]

## Slide 12: What's built, and what's still missing

[1 min]

I want to be straightforward about where this stands.

[Left] Clinician validation isn't complete. We have the workflow, a scoring sheet and a first batch of ten scenarios ready, but no clinician verdicts yet. The EHR link has only been shown with synthetic patients. We haven't tested with real caregivers. And real deployment needs stronger authorization and governance.

[Right] So the three blockers, in order: clinician validation, patient-scoped SMART on FHIR authorization, and real caregiver testing. Everything else, like handoffs, institutional expansion and pilots, comes after those.

We've built the platform and shown the architecture works. We haven't finished the clinical and real-user validation that real-world use needs.

[Ask Frank] Who would be the right clinician to review our first batch, and who would need to sign off on data handling for real records?

## Slide 13: Closing

[20 sec]

[Pause, then read] Dementia care is personal. The support should be too.

CalmGuide offers support in the moment and builds memory across the journey.

Let me show you. I'll start with a caregiver at home on the web, and then the same caregiver on Android.

[Leave this slide up while you switch screens.]
