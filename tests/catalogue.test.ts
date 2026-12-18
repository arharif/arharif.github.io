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
