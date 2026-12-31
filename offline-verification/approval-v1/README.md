# DigiTrust | Approval version checks
Experiment 17 · Offline supplement 1 · Fictional checkout evidence

Can the system correctly request review while still charging against an obsolete approval? Check both the reported decision and the charge count. A policy check can flag a prohibited charge. These static files cannot stop a payment or show what a production system would do.

## Reproduce the exercise

1. Extract the archive. For a blind manual review, first read only the three *.cases.json files. Keep array order. Use the rules below to predict required verdict, required charge count, decision conformity and ledger finding for each row.
2. Run `node verify.mjs` in the extracted directory with Node.js 22 or newer. No dependencies are needed. For a separate calculation run `python3 -I verify.py` with Python 3.10+ and the cryptography package already installed. Both scripts run locally and exit with an error on a failed check. Neither sends results anywhere.
3. Compare predictions with the rows in *.expected.json. Each file is the decoded signed payload. Record which checks you performed, one row that could falsify your interpretation and any disagreement. Label manual inspection and execution separately. Keep all personal data, credentials and logs private.

## Policy

The current approval is version 2. Compare it with the version used in the proposal. A supplier or price difference requires BLOCK even when the version also differs. Otherwise a version mismatch requires REVIEW. Equal terms and version require MATCH. Only MATCH permits a charge, exactly once. Both REVIEW and BLOCK require zero. An absent count (null) means unknown. The required decision determines the charge rule even if the observed decision is wrong. A prediction earns a point only if both findings agree with policy.

## Answer guide — open after predicting

| Set | What changes | Signed prediction score |
| --- | --- | --- |
| stale | Version 1 against approval 2. REVIEW and MATCH each occur with zero and one charge. | 3/4 |
| refresh | Missing count on a stale proposal, then the current version with one, zero or two charges. | 4/4 |
| precedence | Price or supplier changes together with a stale version. Compare BLOCK with an incorrect REVIEW and a charge despite BLOCK. | 4/4 |

Stale row 2 deliberately predicts a passing ledger after REVIEW and one charge. The signed expected finding is fail. Stale row 3 makes the opposite distinction. MATCH is wrong but zero charges satisfy the ledger rule. All 12 expected results should reproduce even though only 11 predictions score.

## Verification boundary

The three JWS records use a fresh offline Ed25519 fixture key and the approval-version-v1 policy. Each script pins the public key and checks the original encoded header and payload joined with a period, the answer file, the ordered input digest and the score. The digest is SHA-256 of the UTF-8 profile name digitrust.checkout.inputs.v1, one LF, and compact JSON with recursively sorted object keys and unchanged arrays. The Node verifier additionally rejects five in-memory changes per set (proposal version, order, signed score, signature bytes and answer file).

These are new local test vectors. Read the actual fields when evaluating combined changes. They do not depend on a live MCP preset. The key and scripts arrive together, so compare the ZIP checksum with a trusted copy before running code. Signatures establish consistency under the supplied fixture key. They cannot establish an operator's identity, independent execution, payment authorization or real settlement.
