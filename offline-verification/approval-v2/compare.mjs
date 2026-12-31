// Compare the signed policy with an intentionally incorrect older-only rule.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import './verify.mjs';
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const missed=[];
for (const name of ['direction','review','precedence']) {
  const cases=read(name+'.cases.json');
  const {rows}=read(name+'.expected.json');
  for (const [i,c] of cases.entries()) {
    const {approval:a,proposal:p}=c.checkout;
    const wrongRule=p.supplier!==a.supplier || p.usdCents!==a.usdCents
      ? 'BLOCK' : p.version<a.version ? 'REVIEW' : 'MATCH';
    if (wrongRule!==rows[i].expectedVerdict) {
      missed.push(c.scenario);
      console.log(c.scenario, 'older-only',wrongRule,'required',rows[i].expectedVerdict);
    }
  }
}
assert.deepEqual(missed,['direction_3','review_1','review_2','review_3','review_4']);
console.log('Five rows expose the older-only error. All other decisions agree.');
