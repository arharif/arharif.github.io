import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assembleCatalogue, fieldNotes } from '../src/lib/publicCatalogue.ts';
const failure = () => Promise.reject(new Error('unavailable'));
test('outage provides only bundled notes and indicates partial coverage', async () => {
  const result = await assembleCatalogue(failure(),failure());
  assert.equal(result.limited,true);
  assert.deepEqual(result.rows,fieldNotes);
  assert.equal(result.rows.length,2);
});
test('a missing topic index preserves public articles and excludes drafts',async()=>{
  const row=fieldNotes[0];
  const result=await assembleCatalogue(failure(),Promise.resolve([row,{...row,status:'draft'},{...row,status:'archived'}]));
  assert.deepEqual(result.rows,[row]);
});
test('an empty live publication stays empty',async()=>{
  assert.deepEqual(await assembleCatalogue(Promise.resolve([]),Promise.resolve([])),{topics:[],rows:[],limited:false});
});

import {matchesTerms, searchTerms} from '../src/lib/searchTerms.ts';
test('Search matches acronyms, Unicode and punctuation consistently', () => {
  assert.equal(matchesTerms('ISO/IEC 27001 – résilience',searchTerms('resilience ISO 27001')),true);
  assert.equal(matchesTerms('NIST SP 800-53',searchTerms('NIST 800.53')),true);
  assert.equal(matchesTerms('أمن المعلومات',searchTerms('المعلومات')),true);
  assert.equal(matchesTerms('NIST CSF',searchTerms('NIST 800.53')),false);
});
