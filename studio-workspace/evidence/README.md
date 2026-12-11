# Browser evidence

- [Desktop at 1440 px](./desktop.webp) shows a keyboard-selected Cedar booking and the matching invoice.
- [Phone at 390 px](./phone.webp) shows the same booking with a one-øre discrepancy in the invoice copy.

Chromium passed the following local checks from the prebuilt Pages files.

| Check | Observed result |
|---|---|
| Keyboard selection in React | Angular received the same booking ID, `f94e4649d1aa4207bc4dfb00ca08f848`, and matched NOK 540.00. |
| Phone and narrow viewport | At 390 and 320 px, the cards stacked, the jump link reached the invoice panel, and the page and frames had no horizontal scrolling. |
| One-øre simulation | The Angular copy was NOK 540.01, the React booking stayed at NOK 540.00, and the matched amount was NOK 0.00. Repeating the action kept the copy at NOK 540.01. Restore returned the original match. |
| Direct Angular keyboard selection | Enter or Space moves visible focus to the comparison heading. The next Tab reaches Add 1 øre. React retains focus when it sends the selection. The standalone invoice comparison opens ready for keyboard use. |
| Blocking either bundle | The other panel remained usable. Retrying the failed panel restored the current selection. Both standalone entries also worked. |
| Recorded constraints | A Birch proposal at 10:00 showed the occupied-slot warning. No browser changes left the demo. The fixture SHA-256 remained unchanged. |
| Release case | The workspace link opens the case where both records agree at NOK 330.00 and the approved amount is NOK 540.00. The case shows reconciliation passing and acceptance failing. |
| Resource requests | The workspace requested only assets on its own local origin. |

These checks used desktop Chromium and emulated phone viewports. They do not establish real-device or screen-reader coverage.
