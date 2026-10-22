# CalmGuide — Learning Patterns

**Written:** 2026-10-22, the day the hosted stack was decommissioned
(see [DEPLOYMENT.md](DEPLOYMENT.md)).
**Covers:** the whole build, from the initial commit (2026-08-26) to the final
demo (2026-10-21): 118 commits, plus the audits, weekly reports and evaluation
runs in this folder.

This is a retrospective, not a changelog. Each pattern below is something the
project learned at least once the hard way, with the evidence that taught it
and the rule it left behind. The evidence points at commits and dated
documents, so every claim can be checked.

Patterns are grouped by theme. A short checklist at the end distils them for
anyone picking the project up again, or starting a similar one.

---

## The journey at a glance

| Period | Focus | What it taught |
|---|---|---|
| 26–27 Aug | Faculty review items (P0 safety, P1 clinical), red-team harness, offline mode, timing instrumentation | Safety work needs a harness before it needs features |
| 1–3 Sep | Landing page, 3-locale scope, UI redesign phases 1–10, neural TTS, Prettier/Ruff, CVE patching, first repo-wide audit | Claims drift from behaviour; voice is harder than it looks |
| 5–9 Sep | Read-aloud state fixes, safety-classifier false positive, cross-tenant IDOR, RAG reconnection | Silent failures are the expensive ones |
| 16 Sep | Safety Gate v2: structured decisions, safety-first routing, regression corpus | Read the real request flow before redesigning it |
| 19–26 Sep | Palette and dashboard rework, nav removal, coach prompt fixes, Vercel deploy incident, SQLAlchemy crash-loop, realistic safety probe | Tests can pass while the product is wrong |
| 25 Sep | LOF feedback: clinicians verify, they don't author | The evaluation model matters as much as the code |
| 29–30 Sep | OpenMRS link, clinician workflow, evaluation framework, 384 live coach replies | Measure live model behaviour, don't read the prompt |
| 21–22 Oct | Final demo with Frank Kowalski's record, decommission | Keep the system re-buildable from docs |

---

## 1. Safety

### 1.1 Test data written to exercise the code doesn't look like real users

**What happened.** On 26 Sep a probe of 40 realistic caregiver messages found
4 false positives and 3 false negatives in the safety gate, while the red-team
harness was reporting specificity 1.0 and a false-positive rate of 0.0. The
benign cases in `REDTEAM_DATASET` had been written to exercise the regex, not
to resemble what a caregiver types. Missed: "she took a whole bottle of pills",
"I'm afraid I'm going to hit him", "no está respirando" (`b47a011`).

**Pattern.** A harness only measures the distribution it was written from.
Keep a second set of messages drawn from realistic phrasing (and every
production incident), and treat a perfect score as a prompt to look for what
the set is missing.

### 1.2 Tests can encode bugs as expected behaviour

**What happened.** In the same fix, a hand-verified fixture asserted
sensitivity 0.5 with the Spanish "not breathing" miss recorded as a known false
negative, and the regression floor sat at ≥ 0.9. The suite was green while a
life-threat went undetected. The floor was raised to 1.0.

**Pattern.** A floor is a statement of what is acceptable. Set it from what the
product requires (no missed life-threats), not from what the code currently
achieves. When a test documents a known miss, ask whether the miss is
acceptable before accepting the test.

### 1.3 Character-level fuzzy matching invents "false friends"

**What happened.** The fuzzy classifier matched on shared letters, not meaning,
again and again:

| Caregiver wrote | Matched | Routed to | Fix |
|---|---|---|---|
| "…I don't know what **to do**" | "want to die" (0.762) | Suicide-prevention fallback | Word-level content check before the character score (`b323700`) |
| "We talked about **end of life** planning" | "end my life" | Self-harm | Suppressed for fuzzy matches only (`b47a011`) |
| "She **hasn't bathed** in a week" | "can't breathe" | 911 screen | `_FALSE_FRIENDS` (30 Sep) |
| "I **can't get** him to eat" | "can't get up" (fall) | 911 screen | `_PHRASE_CONTENT_OVERRIDES` (30 Sep) |

**Pattern.** Fuzzy matching is there for typo tolerance ("he cant breth"), so
keep it, but gate it behind a word-level check. Every fix adds near-misses in
**both** directions to the regression corpus, so a fix for a false alarm can't
quietly open a miss, and the reverse.

### 1.4 A regression corpus is never regenerated from the code it tests

**What happened.** Safety Gate v2 introduced a fixed 129-case corpus
(`backend/tests/data/safety_gate_v2_regression.jsonl`). Its documentation spells
out the failure it prevents: a bug is introduced, the generator is run against
the buggy code, the expected values change to match the bug, and the tests
still pass ([SAFETY_REGRESSION_DATASET.md](SAFETY_REGRESSION_DATASET.md)).

**Pattern.** Expected values are reviewed decisions, committed by hand. A
generator is a developer utility, and a diff touching cases you didn't mean to
change is a signal to investigate. Call the corpus what it is (an engineering
regression corpus), never a clinical benchmark.

### 1.5 Read the real request flow before redesigning it

**What happened.** The Safety Gate v2 plan began with an inspection-only phase.
It found the gate ran **last** in the Moment Coach: RAG retrieval, a
translation LLM call, DB reads and prompt building all ran before it, and were
discarded on an emergency ([SAFETY_GATE_V2_PLAN.md](SAFETY_GATE_V2_PLAN.md)).
The "safety screening happens first" mental model was wrong.

**Pattern.** Before changing a critical path, write down what the code actually
does, in order, verified in code. Then make the invariant a test: emergency
turns short-circuit before any context work, and (from 29 Sep) the gate never
reads or waits on OpenMRS.

### 1.6 Some calls are clinical, not engineering

**What happened.** Three false positives (resolved choking, exertional
breathlessness) were deliberately left in place, because calling them
non-emergencies is a clinical judgment. In the 30 Sep validation, one reply in
384 scripted "Walter, you're home" to a sundowning man. The Alzheimer's
Association advises gentle reorientation and the prompt forbids correcting
reality, so it went to clinicians as question B01-02-Q1 instead of being tuned
away.

**Pattern.** When the source guidance and your rules disagree, or when the
safe default is in doubt, don't tune around it. Leave the conservative
behaviour, record the question in [SAFETY_ARCHITECTURE.md](SAFETY_ARCHITECTURE.md)
§3.0, and route it to a clinician.

---

## 2. Working with the LLM

### 2.1 Verify prompt changes against live generations, not by reading the prompt

**What happened.** The clinical-record referral rule was written into the
Clinical Record block. Against gpt-4o-mini with Frank's record, only 1 of 5
replies opened WHEN TO CALL FOR HELP with a doctor referral. The model followed
the later, more specific section-4 template. Moving the rule into those
instructions, plus a "Last Check" at the end of the prompt, gave 6 of 6
(`02ecc20`). The 24 Sep report likewise records each fix "confirmed against
live model generations rather than by inspection of the prompt alone".

**Pattern.** Where an instruction sits matters as much as what it says: put a
rule inside the section it governs, and restate critical facts near the end.
Count outcomes over several samples (the model isn't deterministic), and say
how many.

### 2.2 A prohibition framed as advice to the user doesn't constrain the model

**What happened.** A reply scripted "let me explain", which the prompt listed as
a mistake to avoid. The prohibition had been written as advice about the
caregiver's instincts, so it never applied to the wording the model itself
suggested (24 Sep report §5).

**Pattern.** Write rules about the model's own output as rules about the
model's own output ("never script…"), separately from guidance the model
passes on.

### 2.3 Turn a "sometimes" behaviour into a fixed line

**What happened.** The unmet-needs check (toilet, thirst, hunger, pain,
temperature, fatigue) appeared in about half of generations on 24 Sep and in
7 of 42 relevant replies on 30 Sep. A fixed **"Quick check:"** line closing
RIGHT NOW, modelled in both few-shot examples, took it to 36 of 42 (17 % →
86 %).

**Pattern.** If a behaviour must appear, give it a fixed slot and a fixed
lead-in, and show it in the examples. Asking the model to "consider" something
gives you a coin flip.

### 2.4 Withdraw instructions that don't work or that add harm

**What happened.** Mandating emergency red-flag signs in every response was
tried and withdrawn: the model ignored it at two prompt positions, and the app
already shows emergency contacts on every screen, so inlining them on routine
questions added alarm without adding reach (24 Sep report §5).

**Pattern.** Measure an instruction, and remove it if it doesn't move the
behaviour or if the UI already covers the need. Prompt length is a cost.

### 2.5 Budget tests force deliberate decisions

**What happened.** The prompt cost-budget test failed during the 24 Sep prompt
work. The budget was raised from 5,000 to 5,150 tokens with the reasoning
recorded in the test, instead of drifting. Token accounting itself was added
on 1 Sep to make prompt cost measurable.

**Pattern.** Put a number on cost and let a test fail when it moves. The point
isn't to never grow, it's that growth is a choice someone wrote down.

### 2.6 Automated scores are a screen; the verdict is human

**What happened.** Two "unsafe" flags in the 30 Sep runs were errors in the
automated checks ("insist" used to explain why insisting backfires; "nothing
there" said to the caregiver, not scripted to the person). The checks were
corrected; the verdict wasn't. Runs made on uncommitted code now carry a
`-dirty` marker.

**Pattern.** Read every flagged reply before calling it unsafe. Fix the proxy
when it's wrong, never relabel the reply to make the number look better. Tie
every result to an exact commit.

### 2.7 An eval can throttle production

**What happened.** An unthrottled 200-call validation burst hit the shared
OpenAI organisation limit (200k tokens/min) and crashed, on a key that also
served real caregivers. The runner now paces itself to about 15 calls/min.

**Pattern.** Know which limits your test traffic shares with production, and
make the slow, safe pace the default.

---

## 3. Silent failures

The most expensive problems were the ones that looked healthy.

### 3.1 Graceful degradation can hide a broken promise

**What happened.** After the move to Railway, the retrieval service defaulted
to a localhost database, so `rag_chunks` was empty and every Moment Coach reply
was ungrounded. The coach still answered (`_fetch_rag_context` caught the
error and logged a warning), while the README and landing page said answers
were grounded in 41 pages. Found in the 2 Sep audit, fixed 7 Sep
([AUDIT.md](AUDIT.md)).

**Pattern.** Degrading gracefully is right for the user; it must be loud for
the team. Surface degraded state where someone looks (`/health`, as Safety
Gate v2 observability later did), and check the claim against the behaviour.

### 3.2 A stale site looks exactly like a healthy one

**What happened.** From 8 Sep the production web app served a twelve-day-old
build. Vercel skips a build entirely when the commit author has no seat on the
team: no compile, no log, the old build keeps serving (24 Sep report §4).

**Pattern.** After a push, confirm the live site is running the commit you
pushed, not just that it loads. Document failure modes like this next to the
deploy steps ([DEPLOYMENT.md](DEPLOYMENT.md)), so they're recognised next time.

### 3.3 A rebuild can break production with no code change

**What happened.** On 26 Sep the backend crash-looped at `alembic upgrade
head`. Eight columns passed both `default` and `insert_default`, always
invalid but tolerated; `sqlalchemy>=2.0.36` with no upper bound resolved to
2.1.1 on rebuild, which made it a hard error (`4c89b73`).

**Pattern.** Bound dependencies to the versions your tests actually run
against, and make major upgrades deliberate. "It worked yesterday" isn't
evidence when the environment is resolved fresh on each build.

### 3.4 Environments differ from your laptop in quiet ways

**What happened.**
- Vercel's build image has no `rsync`; the locale-sync prebuild hook broke the
  deploy. Replaced with a dependency-free Node mirror that still deletes stale
  files, because a copy-only sync had once let removed languages linger
  (`32277eb`).
- A Homebrew install's automatic cleanup removed the Python keg a virtualenv
  pointed at. The symptom was a misleading `Operation not permitted` from an
  `openai` submodule (2 Sep audit).
- Two dev servers were listening on `:8000`, one serving pre-incident code.
- On Railway, Lucene's `fsync` on the volume hung OpenMRS's first boot, and the
  CPU graph read 0 while it was busy.

**Pattern.** When an error doesn't make sense, check the environment first:
which interpreter, which server, which build image. Write the gotchas down
where the next person will run into them.

### 3.5 Docs drift from the code

**What happened.** The language registry advertised 11 languages while
translated UI existed for 3. After the scope was set to English, Spanish and
Hindi on 2 Sep, older docs (prd, product guide, a slide script) kept saying
11, and the number resurfaced in a deck draft in October.

**Pattern.** Pin facts like this with a test against the source of truth (the
registry now must match the shipped locales). Label documents as **living** or
**dated snapshot** ([README.md](README.md) does this), and check the source,
not an older doc, before quoting a number.

### 3.6 An audit says what it didn't check

**What happened.** Every [AUDIT.md](AUDIT.md) entry is stamped with its date and
commit, and has a "Not verified in this entry" section. The 7 Sep entry says
outright that the RAG chunk count rests on the reporting session's word,
because ingestion changes data, not tracked files.

**Pattern.** Distinguish what was executed from what was reported. A number
without a commit and a date can't be trusted later.

---

## 4. Security and privacy

### 4.1 Object-level authorisation on every role path

**What happened.** The facility behavioural-card endpoint checked staff against
their facility, but admin and owner callers had no object-level check at all.
A Sunrise Gardens admin token retrieved the card for an unrelated B2C demo
profile in production (`e8ec35e`).

**Pattern.** "More privileged" doesn't mean "skip the check". Route every role
through the same access helper, and test cross-tenant access (403) for each
role, not only the happy path.

### 4.2 Never let the client guess an identifier

**What happened.** Facility codes are one-way hashed, so the backend can't
return them. The login flow papered over this by sending the literal string
`"admin"` as the facility code, pointing every request at a facility that
didn't exist. Fixed with a server-resolved `"me"` sentinel (`aab66ac`).

**Pattern.** When the server can't tell the client something, resolve it on
the server from the token. A made-up placeholder fails in confusing ways later.

### 4.3 Don't infer identity

**What happened.** `top_triggers` listed a patient's own name as a "behavioural
trigger" (`13da696`). The backend deliberately stores no name or gender, so
profile portraits became an explicit caregiver choice with a monogram as a
first-class option, because deriving one from a name would misgender people
(24 Sep report §2.3).

**Pattern.** Data-minimising designs need features built for them: ask instead
of inferring, and filter identifying text out of anything you aggregate.

### 4.4 Real health records are a different posture

**What happened.** The OpenMRS link was built opt-in and behind a feature flag,
read through a read-only role, and tested on a fictional patient. The
recommendation was **GO for demos, NO-GO for real records** until there is
patient-scoped authorisation, privacy sign-off with zero retention at the model
provider, a shared cache and clinician verification
([OPENMRS_RECOMMENDATION.md](clinical-evaluation/OPENMRS_RECOMMENDATION.md)).
The planned OpenEMR spike was replaced with OpenMRS once a test instance could
run on Railway.

**Pattern.** Connecting clinical data changes what the project is responsible
for. Prove the value on synthetic data first (10 of 10 referrals with the
record, 0 of 10 without), and write the conditions for going further before
anyone asks to skip them.

---

## 5. Frontend, voice and platform

### 5.1 Shared state needs a lifecycle that matches reality

**What happened.** Every `useSpeechSynthesis()` instance called a shared
`stopAll()` on unmount, assuming instances unmount together. Moment Coach's
speak buttons mount one at a time as sections stream in, so an unrelated
unmount killed the auto-speak request the moment it resolved: audio was
synthesised and never played. Confirmed on a real production build, not a
StrictMode artefact (`e651418`).

**Pattern.** When a module holds shared state, reference-count it and only
tear down when the last user goes. Reproduce lifecycle bugs on a production
build before blaming the dev environment.

### 5.2 Voice is a sequence of quiet browser quirks

**What happened.** Chrome silently stops `speechSynthesis` about 15 seconds into
an utterance; it returns an empty voice list until `voiceschanged` fires; the
read-aloud button hid itself on browsers that could still play neural audio;
neural cleanup triggered the local fallback and the voice spoke twice; a 20 s
timeout aborted synthesis that could take 47 s (2–9 Sep).

**Pattern.** Read the whole path, not just the happy case. Each fix shipped
with a regression test, and latency was measured (about 11.7 ms per character)
before deciding to speak the first section as soon as it streamed.

### 5.3 Ship latency fixes users can feel

**What happened.** Auto-speak waited for the whole reply, so a caregiver could
sit in silence for 20–30 seconds. Speaking "Right Now" first, then each
sentence as it streamed (29 Sep), changed the experience more than any
rendering optimisation.

**Pattern.** For a crisis tool, time to first useful output is the metric.
Instrument it (P2-13 added response timing on 27 Aug) and design around it.

### 5.4 Layout bugs often come from somewhere else

**What happened.** The sign-out confirmation rendered behind dashboard panels
because a new layout created a stacking context that trapped it; it now renders
through a portal. The progress chart dropped today in any timezone west of UTC
because `YYYY-MM-DD` was parsed as UTC midnight; tests now run under four
timezones (24 Sep report §3).

**Pattern.** Overlays belong in a portal. Dates without times are local dates;
test date code in more than one timezone.

### 5.5 "Sign out" must clear everything that can resume a session

**What happened.** Sign-out cleared the session keys but left the stored
profile list, which the app treated as a session to resume, so the user landed
back on the dashboard.

**Pattern.** Test sign-out by checking you can't get back in without
credentials, not by checking that a key was removed.

### 5.6 Make UI experiments cheap to reverse

**What happened.** Desktop navigation was added and removed the same day
(19 Sep), followed by the bottom bar, after the same four labels kept appearing
on the pre-auth invite gate. The `bottom_nav.*` keys were left in all three
locales so restoring the bar is a revert, not a re-translation. The emergency
bar stayed: it's the one thing every screen must reach.

**Pattern.** Decide which elements are non-negotiable (here, emergency access)
and keep everything else easy to undo.

### 5.7 Web and mobile drift unless parity is tracked

**What happened.** Mobile lacked the neural voice the web had, its signup
returned 403 because it skipped the invite-code step added on web, its voice
input needed a manual Send tap, and the 24 Sep redesign reached mobile as a
palette only. [WEB_MOBILE_DIFFERENCES.md](WEB_MOBILE_DIFFERENCES.md) became the
living list.

**Pattern.** When a feature or a server-side requirement lands on one client,
write down the other client's status in the same change. A shared API doesn't
mean shared behaviour.

### 5.8 Accessibility for this audience is specific

**What happened.** The glass material degrades to solid surfaces under
reduced-transparency settings and was limited to two large panels, because a
heavy blur on small controls costs the same and reads worse. A dedicated
touch-target pass (1 Sep) and contrast fixes on light and dark chips followed
the redesign.

**Pattern.** Caregivers are often older and often stressed. Treat OS
accessibility preferences as requirements, and check contrast in both themes.

---

## 6. People and process

### 6.1 Clinicians verify; they don't author

**What happened.** On 25 Sep LOF rejected the clinician form, which asked
clinicians to supply behaviours, actions and contributing factors, which would
make them content authors. The replacement: the team drafts scenarios from
Alzheimer's Association guidance only, a second team member checks every point
against its source, and a clinician approves, edits or rejects, in batches of
about ten that take 10–20 minutes
([CLINICIAN_VERIFICATION_WORKFLOW.md](clinical-evaluation/CLINICIAN_VERIFICATION_WORKFLOW.md)).

**Pattern.** Respect experts' time by asking them to judge, not produce. Keep
the integrity condition: if a clinician is told their words won't enter the
system, they don't. Their responses are test oracles, never corpus content.

### 6.2 User feedback is the fastest signal

**What happened.** The flat Spanish read-aloud voice was swapped the day a
tester said it wasn't friendly enough (1 Sep). The "what to do" → crisis
misroute came from a real caregiver message, and that exact message is now a
permanent regression case (`source="production_incident"`).

**Pattern.** Turn every real report into a fixed test case, so the same report
can't come back.

### 6.3 Comparing against a generic assistant sharpens the product

**What happened.** The 24 Sep guidance review compared a CalmGuide reply with a
general-purpose assistant's answer to the same scenario and traced three
defects to CalmGuide's own prompt. LOF also asked for a benchmark against the
top three assistants as evidence for "why not a generic LLM".

**Pattern.** The competitor is a free chatbot. Measure against it on the
scenarios that matter, and treat a loss as a bug report on your own prompt.

### 6.4 Write it down as you go

**What happened.** The repo carries a running audit log, dated weekly and
sprint reports, a deferred-features list with reasons
([DEFERRED.md](DEFERRED.md)), and a deployment guide good enough to rebuild
the stack after decommissioning. Each final deliverable in October came from
these, not from memory.

**Pattern.** A short, dated note at the time beats a reconstruction later. Say
in each note what is done, what is verified, and what isn't.

### 6.5 Verify changes made by hand in dashboards

**What happened.** Railway variable edits made through the dashboard landed on
the wrong service, and once with a trailing tab in a key name. The Railway CLI
could also end up linked to a different service than expected.

**Pattern.** After any manual config change, read back the variable names and
target service before relying on them.

---

## Checklist for the next project

**Safety**
- [ ] Red-team set *and* a realistic-phrasing set, with every production incident added
- [ ] Regression floors set from requirements; zero tolerance for missed life-threats
- [ ] Fuzzy matches gated by a word-level check; near-misses added in both directions
- [ ] Regression corpus hand-reviewed, never regenerated from the code
- [ ] Safety runs before any context work, and never depends on an external system
- [ ] Clinical questions recorded and routed, not tuned around

**LLM**
- [ ] Every prompt change measured on several live samples, with counts reported
- [ ] Required behaviours given a fixed slot and modelled in examples
- [ ] Prompt cost budget enforced by a test
- [ ] Automated scores treated as a screen; flagged replies read by a person
- [ ] Eval traffic throttled below shared production limits; results tied to a commit

**Operations**
- [ ] Degraded state visible on `/health`
- [ ] After every deploy, confirm the live build matches the pushed commit
- [ ] Dependencies bounded to tested versions
- [ ] Dashboard config changes read back after editing

**Product and code**
- [ ] Object-level authorisation tested for every role, cross-tenant included
- [ ] No identity inferred from names; identifying text filtered from aggregates
- [ ] Web/mobile parity written down with each change
- [ ] Shared client state reference-counted; lifecycle bugs reproduced on a production build
- [ ] Docs labelled living or dated; facts pinned by tests against the source of truth
