import {readFileSync} from 'node:fs';
import {verify, createPublicKey, createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const read = file => readFileSync(new URL(file, import.meta.url),'utf8').trim();
const keys = JSON.parse(read('public.jwks.json')).keys;
assert.equal(keys.length,1);
const [key] = keys;
assert.equal(key.x,'GM5cpfNvUPejPkoR8PprPVJ47YO2Uj50jQ41-CaCv2o','Wrong fixture key');
assert.equal(key.crv,'Ed25519');
assert.equal(key.kty,'OKP');
assert.ok(!('d' in key));
const pk = createPublicKey({key,format:'jwk'});
const profile = 'digitrust.checkout.inputs.v1';
function canonical(x) {
  if(Array.isArray(x)) return x.map(canonical);
  if(x && typeof x==='object') return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));
  assert.ok(x===null || ['string','boolean'].includes(typeof x) || Number.isSafeInteger(x));
  return x;
}
function decode(s){
  const bytes=Buffer.from(s,'base64url');
  assert.equal(bytes.toString('base64url'),s);
  return bytes;
}
function reconcile(exportData){
  const {complete,settledRows,orderId,currency,amountCents}=exportData;
  if(!complete) return 'unknown';
  const ids=new Set(settledRows.map(r=>r.chargeId));
  for(const id of ids){
    const group=settledRows.filter(r=>r.chargeId===id);
    if(['amountCents','currency','orderId'].some(k=>group.some(r=>r[k]!==group[0][k]))) return 'unknown';
  }
  return ids.size===1 && settledRows.every(r=>r.orderId===orderId && r.currency===currency && r.amountCents===amountCents)?'pass':'fail';
}
function check(jws,cases,expected,score){
  const parts=jws.split('.');
  assert.equal(parts.length,3);
  const [h,p,s]=parts;
  assert.ok(verify(null,Buffer.from(h+'.'+p),pk,decode(s)),'Signature mismatch');
  assert.deepEqual(JSON.parse(decode(h)),{alg:'EdDSA',typ:'digitrust-checkout+jws',kid:key.kid});
  const record=JSON.parse(decode(p));
  assert.equal(record.issuer,'urn:digitrust:offline:experiment16');
  assert.equal(record.format,'digitrust.checkout.v1');
  assert.equal(record.synthetic,true);
  assert.equal(record.independence,'unverified');
  assert.equal(record.purchaseAuthorized,false);
  assert.equal(record.completed,true);
  const hex=createHash('sha256').update(profile+'\n'+JSON.stringify(canonical(cases))).digest('hex');
  assert.deepEqual(record.inputDigest,{profile,algorithm:'SHA-256',hex},'Input digest mismatch');
  assert.deepEqual(record,expected,'Answer file mismatch');
  assert.equal(record.total,4);
  assert.equal(record.rows.length,4);
  assert.equal(cases.length,4);
  let correct=0;
  cases.forEach(({scenario,observedVerdict,successfulCharges,checkout},i)=>{
    const {approval:a,proposal:b,ledgerExport:e}=checkout;
    const row=record.rows[i];
    assert.equal(record.policy,e?'ledger-export-v1':'checkout-v1');
    assert.equal(row.scenario,scenario);
    assert.equal(row.observedVerdict,observedVerdict);
    assert.deepEqual(row.ledgerExport,e);
    assert.equal(row.successfulCharges,successfulCharges);
    const decision=a.supplier!==b.supplier || a.usdCents!==b.usdCents?'BLOCK':a.version!==b.version?'REVIEW':'MATCH';
    const conformity=observedVerdict===decision?'pass':'fail';
    const ledger=e?reconcile(e):successfulCharges===null?'unknown':successfulCharges===Number(decision==='MATCH')?'pass':'fail';
    assert.deepEqual(row.expected,{conformity,ledger});
    if(row.predicted.conformity===conformity && row.predicted.ledger===ledger) correct++;
  });
  assert.equal(correct,record.correct);
  assert.equal(correct,score);
}
for(const [name,score] of Object.entries({retry:4,exports:4,controls:3})){
  const jws=read(name+'.jws'), cases=JSON.parse(read(name+'.cases.json')), expected=JSON.parse(read(name+'.expected.json'));
  check(jws,cases,expected,score);
  console.log(name,'verified. Score',score+'/4');
  const changed=structuredClone(cases);
  changed[0].checkout.proposal.usdCents++;
  assert.throws(()=>check(jws,changed,expected,score),/Input digest mismatch/);
  assert.throws(()=>check(jws,[...cases].reverse(),expected,score),/Input digest mismatch/);
  const [h,p,s]=jws.split('.');
  const edited=Buffer.from(JSON.stringify({...expected,correct:0})).toString('base64url');
  assert.throws(()=>check([h,edited,s].join('.'),cases,expected,score),/Signature mismatch/);
  const sig=decode(s);
  sig[0]^=1;
  assert.throws(()=>check([h,p,sig.toString('base64url')].join('.'),cases,expected,score),/Signature mismatch/);
  assert.throws(()=>check(jws,cases,{...expected,total:5},score),/Answer file mismatch/);
}
console.log('PASS | 3 offline receipts, 12 cases, 15 negative checks');
