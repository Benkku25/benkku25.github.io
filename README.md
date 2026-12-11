# Harbans Singh Grewal

Technical Lead & Solutions Architect · Oslo, Norway · 12+ years in enterprise software

[Enterprise work](https://simplyharbans.github.io/#work) · [Career](https://simplyharbans.github.io/#career) · [Banking outcomes](https://simplyharbans.github.io/#results) · [React and Angular workspace](https://simplyharbans.github.io/studio-workspace/) · [Run the studio desk](https://simplyharbans.github.io/desk/) · [Download the runnable pilot](https://simplyharbans.github.io/Timbre.zip)

[Printable CV](Harbans-Grewal-CV.pdf) · [Filter projects by technology](https://simplyharbans.github.io/#projects)

## Enterprise delivery

I designed and use Software Delivery Intelligence, a multi-agent system for investigating defects, implementing changes and reviewing evidence. The site follows one investigation from a stale arrival time to a merged fix. My client work covers Wallenius Wilhelmsen, Widerøe / Norwegian and Storebrand / SPP Technology through Cognizant Norge, followed here by my earlier work at JPMorgan Chase in India.

### JPMorgan Chase · Senior Full-Stack Engineer

| Work | Before | After |
| --- | ---: | ---: |
| Deployment across six teams | 45 minutes | 10 minutes |
| Product onboarding with configurable reference data services | 3 months | 2 weeks |
| Parallel processing of 10,000 records | 8 hours | 2 hours |

## Timbre · a studio coordinator’s workflow

[Open the desk](https://simplyharbans.github.io/desk/) · [Read the field brief](https://simplyharbans.github.io/desk/#field) · [Inspect the paired AI trial](https://simplyharbans.github.io/desk/#ai)

The [desk](desk/) follows the same synthetic case from reviewed intake to a replacement offer, confirmation recovery, reconciliation and sign-off. It sends a read-only snapshot to both microfrontends. The [Spring Security and Spring AI service](https://github.com/SimplyHarbans/studio-schedule-approvals/tree/main/intake) includes its own copy of this desk behind a staff login. The [Python reviewer](https://github.com/SimplyHarbans/timbre-acceptance/tree/master/case-review) checks a downloaded case independently.

## Separate recordings and exercises

A rehearsal room was reserved, but the calendar stopped before the reply arrived. Timbre explores whether the desk can recover the original receipt without booking or invoicing twice.

- **[Studio workspace](studio-workspace/README.md)** runs independently built React 19 and Angular 21 microfrontends. The shell shares one booking selection. The bare route starts with a recorded export. A handoff from the desk replaces it with the current booking in both panels.
- **Desk** runs a small browser implementation. Advance a competing booking, approve or decline the higher price and reload after the reply is withheld. IndexedDB holds the command, reservation, invoice and receipt together. Reset starts another exercise. The visible IDs belong to this device.
- **Pilot report** opens a [recorded shift](pilot-report.json) from the [local Python service](https://github.com/SimplyHarbans/timbre-studio/tree/20ae782fafb76b42bec5f98bcff4ed4ed42d5128). The service actually exits after committing the booking. Choose any request to inspect the event trace. Duplicate an invoice, remove it or change its amount by one øre. The checker compares the entire batch. Restore the original or open your own synthetic report locally.
- **Policy and language** are short decision exercises. The Python download includes the larger retrieval benchmark and an offline bilingual model with published error cases.

The viewer also accepts a single recovered confirmation from the restarted Python desk. The recovered file has no shift history. Its booking and registered invoice, when present, are checked separately from a full run. A proposed, missing, unavailable or conflicting invoice cannot be reported as a match.

The keyboard-accessible handpan is generated in the browser. Select a note or play the short D Kurd study. The image uses a procedural steel height field. Web Audio synthesises the strike and decaying partials. There are no recorded samples.

The browser exercise and Python service are independent. No live studio, payment service or hosted calendar is connected. The viewer checks billing consistency only. It cannot authenticate imported records. The downloadable cross-project test also verifies approval, recovery and submission to a durable local invoice register.

## Run and check

Serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit [the local site](http://127.0.0.1:8000/#timbre). Run `node --test` with Node 24. No packages are required.

The invoice checker is generated from the pure function in [reconcile.ts](https://github.com/SimplyHarbans/timbre-invoice-review/blob/bbfaf6371ae6f5a90f348952c841be46e2863776/reconcile.ts). Run `node sync-check.mjs ../timbre-invoice-review/reconcile.ts --check` to compare using Node 24.24. Remove the flag to regenerate and review the diff before committing. The report tests use the recorded service export as input.

Run `python3 live.py` from the downloaded timbre-studio directory to drive a fresh shift from start through invoice registration. The download contains the pilot and selected companion sources from eight public revisions identified by commit and Git blob in SOURCES.json. After extracting it, open START-HERE.md. All report data is fictional.

## What is a missed escalation worth?

The [routing comparison](https://simplyharbans.github.io/#routing-cost) uses the 24-message English and Norwegian challenge from [Timbre routing](https://github.com/SimplyHarbans/timbre-studio/tree/9cc794310463659ff36706b9cccfb8e71d88444a/routing). The slider changes the penalty per miss. The original recommendations and observed errors stay fixed. Run `python3 -B -m routing.review --json > /tmp/timbre-routing.json` in the studio checkout, then `ROUTING_REPORT=/tmp/timbre-routing.json node --test routing-cost.test.mjs` here to check the comparison against fresh output.

The [Kotlin reviewer](https://github.com/SimplyHarbans/submission-outcomes/tree/main/kotlin-review) explains why a recovered receipt, a replayed command and the recorded booking represent just one reservation. It withholds that count when the evidence disagrees.

## Would you release this change?

[Compare the three recorded cases](https://simplyharbans.github.io/decision-study/). An unchanged booking matches, a one-øre difference fails both checks, and a consistent but wrong price passes reconciliation while failing independent acceptance. The [recorder](decision-study/record.py) reproduces the output with the source bundle. Run `python3 -B decision-study/test_record.py /path/to/Timbre` after extracting it.
