# Timbre Studio Workspace

Open a case in the [booking desk](../desk/) to review your own synthetic booking, or visit the [workspace](./index.html) directly for a recorded shift.

## Compare the desk's three amounts

1. Reserve Cedar at NOK 540 and choose the billing scenario where both downstream rows report NOK 330.
2. Open the desk’s workspace link. Confirm the booking and invoice IDs in React and Angular. The invoice and register agree, but the quote differs by NOK 210. Angular holds the invoice and counts NOK 0 matched.
3. Correct the billing rows in the desk. Reopen the comparison and confirm the same IDs, now matched at NOK 540. Old links preserve the earlier snapshot.

The desk appends a `#handoff=` URL fragment containing unpadded base64url UTF-8 JSON. The `?desk=1` marker keeps a truncated link from opening the recorded example. The shell and both standalone panels check the eight fields of `timbre.handoff.v1`, including the paired IDs, room price and integer amounts in øre. Each panel reads the same fragment independently. Invalid snapshots display an error. All three comparisons are read-only.

The two-row checker compares the register and invoice. A separate comparison checks the approved amount. The snapshot carries no customer identity. The adapter uses one fixed synthetic customer for both rows, so this case cannot establish customer ownership. A link may persist in local history and can be edited. Use only fictional data. The signed-in desk owns its saved record.

## Run the published assets locally

From the repository root, serve the static files.

```sh
python3 -m http.server 8088 --bind 127.0.0.1
```

Visit `http://127.0.0.1:8088/studio-workspace/`. Select **Cedar · 10:00** in React. Angular will show request **R-101**, the same booking ID and **NOK 540.00 matched**. Select **Add 1 øre** to compare the recorded NOK 540.00 booking with a copy of the invoice at NOK 540.01. The matched amount becomes NOK 0.00. **Restore original** returns the match. In React, the planning comparison flags Birch at 10:00 as occupied in the recorded report.

A match checks agreement within the export. Use [Would you release this change?](../decision-study/) to compare a case where both records match at NOK 330.00 even though the Cedar offer was approved at NOK 540.00.

The static shell links to both independent pages. If one bundle fails to start, the other stays usable. If React is unavailable, select the recorded booking directly in Angular. A panel restarted through **Retry** receives the shell’s current selection.

## Rebuild independently

Use Node 24 and npm. Each command pair can run independently from this repository root and needs only its own lockfile and the shared source directory.

```sh
(cd studio-workspace/source/react && npm ci && npm run build)
(cd studio-workspace/source/angular && npm ci && npm run build)
node --test studio-workspace/source/shared/*.test.mjs
```

- React 19 bundles with esbuild to `studio-workspace/booking/`. Angular 21 uses the Angular CLI application builder with ahead-of-time template compilation and emits to `studio-workspace/invoice/`.
- The prebuilt assets are checked in. Pages needs no build step, npm registry, CDN, server API or external fonts to run the section. All browser paths are relative.
- For the recorded shift, the shell embeds the two documents and relays a booking ID using `timbre.workspace.v1` messages. It checks the message origin and frame, then each panel resolves the ID against its own bundled copy of the same fixture. There are no cross-framework runtime imports. A panel failure does not block its peer.

## Sources and scope

- `source/shared/pilot-report.json` and `invoice.mjs` are unchanged copies from website revision [`d220c026`](https://github.com/SimplyHarbans/simplyharbans.github.io/tree/d220c026f4f1b74f6179383a94e2a01a7c1ea17f). The report SHA-256 is `2bf2c3960b1471b2938cf5b93fb07c2f3273767e8ce58fc602c46cd1438e1353`.
- `source/shared/scheduling.mjs` is copied from the scheduling review [`25f91c7`](https://github.com/SimplyHarbans/studio-schedule-review/blob/25f91c7358e6354e84e84d81141c28bcb785b72e/src/timbre-review.js). The preview uses its checks for supported rooms and times, unchanged offers and observed conflicts. It does not quote a new price or establish live availability.
- Angular checks the entire export even when displaying one booking, so reused request or invoice IDs remain exceptions. The copy changes only the selected invoice amount. The fixture is a recorded shift with an invoice export. Agreement cannot establish invoice registration, payment, calendar authority or customer consent.

[Recorded shift desktop and phone verification](./evidence/README.md)
