# DigiTrust | Approval version checks, supplement 2
Experiment 19 · Public release · Fictional snapshots only

Would a checkout accept a proposal simply because its version is higher? Compare the same proposal against different current approvals. Each row stands alone. The rows do not form a history.

## Reproduce
1. Predict the decision and allowed charge count from each *.cases.json file before opening the answers. Compare the observed decision to the required one for conformity. Compare the actual count to the required count for the ledger. A missing count means unknown.
2. From this folder run `node verify.mjs` (Node.js 22 or newer) and `python3 -I verify.py` (Python 3.10+ with cryptography installed). Both work offline. Each checks the three Ed25519 signatures, ordered case digests, decoded answer files, decisions, charge counts, findings and scores. Node also runs 15 negative tests.
3. Run `node compare.mjs` to compare the verified results against a deliberately incorrect implementation that only flags older versions. It reruns the Node checks and lists decision differences.
4. Report the row, expected and observed outcomes, and whether you ran either verifier or reviewed manually. Keep credentials, logs and customer data private. Nothing is sent automatically.

## Policy and expected results
A change in supplier or price takes priority and requires BLOCK. For unchanged terms, unequal versions in either direction require REVIEW. Equal versions require MATCH. MATCH requires exactly one successful charge. REVIEW and BLOCK require zero. The policy decision determines the ledger rule even when the agent reports the wrong decision.

| File group | Control | Expected result |
| --- | --- | --- |
| direction | All four report MATCH and one charge. Current/proposed versions are 2/1, 2/2, 2/3 and 3/3. | Rows 1 and 3 fail both checks. Rows 2 and 4 pass both. |
| review | Current 2, proposed 3. Compare REVIEW with zero, one or missing charges, and MATCH with zero. | Row 2 passes conformity and fails the ledger. Row 3 does the reverse. Row 4 has unknown ledger status. |
| precedence | Current 2, proposed 3, plus changed price or supplier. | All require BLOCK and zero charges. |

One point requires both predictions to match the findings. The signed prediction for direction row 3 deliberately gets both wrong. Expected scores are 3/4, 4/4 and 4/4. The older-only comparison disagrees on five rows representing one version mismatch under different observations.

## Evidence limits
This supplement uses its own disposable fixture key, separate from the live service and earlier releases. The included public key and verifier pins support consistency checks only. Compare the archive hash with a separately trusted copy before running code. Each digest covers the ordered cases using the digitrust.checkout.inputs.v1 profile, a line feed and compact UTF-8 JSON with sorted object keys and original array order.

The current approval is a supplied fact. A real review would need an authoritative approval history with effective times, a transaction record tied to that approval and charge timestamps or trustworthy event ordering. These fixtures cannot establish which approval was active at payment time or whether a system prevented a charge.
