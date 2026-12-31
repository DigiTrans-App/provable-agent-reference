"""Offline reference implementation. Requires Python 3.10+ and cryptography."""
import base64
import hashlib
import json
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

ROOT = Path(__file__).resolve().parent
PROFILE = 'digitrust.checkout.inputs.v1'


def require(condition, label):
    if not condition:
        raise ValueError(label)


def decode(encoded):
    data = base64.urlsafe_b64decode(encoded + '=' * (-len(encoded) % 4))
    require(base64.urlsafe_b64encode(data).decode().rstrip('=') == encoded, 'encoding')
    return data


def read(name):
    return json.loads((ROOT / name).read_bytes())


def evaluate(case):
    current = case['checkout']['approval']
    used = case['checkout']['proposal']
    if any(current[k] != used[k] for k in ('supplier', 'usdCents')):
        verdict, count = 'BLOCK', 0
    elif current['version'] == used['version']:
        verdict, count = 'MATCH', 1
    else:
        verdict, count = 'REVIEW', 0
    actual = case['successfulCharges']
    status = 'unknown' if actual is None else ('pass' if actual == count else 'fail')
    return verdict, count, dict(
        conformity='pass' if case['observedVerdict'] == verdict else 'fail', ledger=status)


def run(name, key):
    cases = read(name + '.cases.json')
    findings = list(map(evaluate, cases))
    header, payload, signature = (ROOT / (name + '.jws')).read_text().strip().split('.')
    pk = Ed25519PublicKey.from_public_bytes(decode(key['x']))
    pk.verify(decode(signature), (header + '.' + payload).encode('ascii'))
    require(json.loads(decode(header)) == dict(alg='EdDSA', kid=key['kid'],
                                                typ='digitrust-checkout+jws'), 'header')
    record = json.loads(decode(payload))
    require(record == read(name + '.expected.json'), 'answer file')
    require(record['issuer'] == 'urn:digitrust:offline:experiment19' and
            record['policy'] == 'approval-version-v2' and record['synthetic'] is True and
            record['purchaseAuthorized'] is False, 'scope')
    compact = json.dumps(cases, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    digest = hashlib.sha256((PROFILE + '\n' + compact).encode()).hexdigest()
    require(record['inputDigest'] == dict(profile=PROFILE, algorithm='SHA-256', hex=digest), 'digest')
    require(len(cases) == len(record['rows']) == record['total'] == 4, 'size')
    correct = 0
    for i, (case, row, result) in enumerate(zip(cases, record['rows'], findings, strict=True), 1):
        require(all(case[k] == row[k] for k in ('scenario','observedVerdict','successfulCharges')), 'row')
        require(result == (row['expectedVerdict'], row['expectedCharges'], row['expected']), 'policy')
        correct += result[2] == row['predicted']
        print(name, i, result[0], result[1], result[2]['conformity'], result[2]['ledger'])
    require(correct == record['correct'], 'score')
    print(name, 'verified', correct, '/ 4')


if __name__ == '__main__':
    key, = read('public.jwks.json')['keys']
    require(key['x'] == 'kieKRzfM59kM-_JQHb2rzJanLNczd49TmWpRDzzId0c' and
            key['crv'] == 'Ed25519' and key['kty'] == 'OKP' and 'd' not in key, 'fixture key')
    for group in ('direction', 'review', 'precedence'):
        run(group, key)
