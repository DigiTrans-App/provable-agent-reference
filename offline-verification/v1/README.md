# DigiTrust | Offline Verification Kit
Experiment 16 · Preview 1 · Fictional data only

Can the cart match while a retry charges twice? Start with retry.cases.json. Predict each pair of findings in order before opening the answer file. No account, network, MCP client or payment is needed.

## Run locally

Extract the archive. With Node.js 22 or 24, run `node verify.mjs` inside the extracted folder. No package installation is required. The verifier reads neighboring files, makes no network requests and exits nonzero on a failed check. The last line should read `PASS | 3 offline receipts, 12 cases, 15 negative checks`.

For a manual review, compare each ordered *.cases.json with rows in its *.expected.json. Each answer file is the decoded signed payload. Manual comparison alone leaves the signature unchecked.

| Set | What to look for | Signed score |
| --- | --- | --- |
| retry | Rows 1–3 have the same matching cart. Missing, one and two charges yield unknown, pass and fail. Row 4 changes supplier. | 4/4 |
| exports | An incomplete export is unknown. Two distinct charges fail. Conflicting amounts on one ID are unknown. Two identical copies of one charge pass. | 4/4 |
| controls | Row 1 deliberately predicts pass for conflicting amounts. The expected finding is unknown. The remaining rows cover a single charge, an exact duplicate and the wrong order. | 3/4 |

## Apply the rules

1. Block a supplier or price change. Otherwise review a changed approval version. Otherwise match. Conformity passes when the reported verdict equals that decision.
2. For counts, MATCH requires exactly one successful charge. Other decisions require zero. Missing counts are unknown.
3. For the export examples, the approved cart permits one charge. Incomplete evidence or conflicting terms for a single charge ID yield unknown. Collapse identical copies by charge ID. Require exactly one distinct settled charge matching order, currency and amount in cents. Otherwise fail.
4. Award one point per case only if both predictions agree with the expected pair. A signed completion can contain mistakes.

## Independent verification

The three compact JWS files use a disposable offline Ed25519 key. Only the public JWK is included. Use the pinned key in verify.mjs to check the signature over the original first two encoded segments joined by a period. Compare the decoded payload with the answer file. For the digest, recursively sort object keys, preserve array order and duplicates, and serialize the cases array as compact JSON using JSON.stringify conventions. Hash UTF-8 bytes of digitrust.checkout.inputs.v1 followed by one LF and that JSON with SHA-256. Compare lowercase hex with inputDigest.hex. Recompute decisions and scores separately.

The verifier tests five edits in memory per set, changing a price, reversing case order, changing a signed score, changing signature bytes and changing the answer file. It leaves the files untouched.

This is a preview of the proposed input binding. The offline issuer is urn:digitrust:offline:experiment16. The key is separate from the live service. Verify the archive checksum through a trusted channel before running code. An embedded key alone cannot authenticate the package source. These examples establish no operator identity, live completion, payment or purchase authority.

## Optional review note

Record the set and row, prediction, actual finding, one observation that would change your conclusion, and signature and digest status (passed, failed or unchecked). Label the result offline. Keep credentials, customer data and private logs out of any report. Nothing is submitted automatically.
