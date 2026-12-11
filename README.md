# Harbans Singh Grewal

[Portfolio](https://simplyharbans.github.io/) · [Run the studio desk](https://simplyharbans.github.io/#timbre) · [Download the runnable pilot](https://simplyharbans.github.io/Timbre.zip)

A rehearsal room was reserved, but the calendar stopped before the reply arrived. Timbre explores whether the desk can recover the original receipt without booking or invoicing twice.

- **Desk** runs a small browser implementation. Advance a competing booking, approve or decline the higher price and reload after the reply is withheld. IndexedDB holds the command, reservation, invoice and receipt together. Reset starts another exercise. The visible IDs belong to this device.
- **Pilot report** opens a [recorded shift](pilot-report.json) from the [local Python service](https://github.com/SimplyHarbans/timbre-studio/tree/20ae782fafb76b42bec5f98bcff4ed4ed42d5128). The service actually exits after committing the booking. Choose any request to inspect the event trace. Duplicate an invoice, remove it or change its amount by one øre. The checker compares the entire batch. Restore the original or open your own synthetic report locally.
- **Policy and language** are short decision exercises. The Python download includes the larger retrieval benchmark and an offline bilingual model with published error cases.

The viewer also accepts a single recovered confirmation from the restarted Python desk. The recovered file has no shift history. Its booking and registered invoice, when present, are checked separately from a full run. A proposed, missing, unavailable or conflicting invoice cannot be reported as a match.

The keyboard-accessible handpan is generated in the browser. Select a note or play the short D Kurd study. The image uses a procedural steel height field. Web Audio synthesises the strike and decaying partials. There are no recorded samples.

The browser exercise and Python service are independent. No live studio, payment service or hosted calendar is connected. The viewer checks billing consistency only. It cannot authenticate imported records. The downloadable cross-project test also verifies approval, recovery and submission to a durable local invoice register.

## Run and check

Serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit [the local site](http://127.0.0.1:8000/#timbre). Run `node --test` with Node 24. No packages are required.

The invoice checker is generated from the pure function in [reconcile.ts](https://github.com/SimplyHarbans/timbre-invoice-review/blob/bbfaf6371ae6f5a90f348952c841be46e2863776/reconcile.ts). Run `node sync-check.mjs ../timbre-invoice-review/reconcile.ts --check` to compare using Node 24.24. Remove the flag to regenerate and review the diff before committing. The report tests use the recorded service export as input.

Run `python3 live.py` from the downloaded timbre-studio directory to drive a fresh shift from start through invoice registration. The download contains the pilot and selected checker sources from three public revisions identified by commit and Git blob in SOURCES.json. After extracting it, open START-HERE.md. All report data is fictional.
