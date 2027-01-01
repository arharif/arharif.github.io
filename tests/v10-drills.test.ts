import test from "node:test";
import assert from "node:assert/strict";
import { initial, decode } from "../src/academic/pro/simulators.ts";
import { rooms } from "../src/academic/pro/labIndex.ts";

for (const [id] of rooms) {
  test(id+" rejects impossible recovery and restores permitted checkpoint order",()=>{
    const session = initial();
    session.values = id==="model" ? [1,2,2,1,2,1,2,1,2,0] : [2,1,2,1,2,1,2,1,2,0];
    session.passed = 3;
    const restore=()=>decode(id,JSON.stringify(session));
    session.drill.third=true;
    assert.throws(restore,/Invalid checkpoint/);
    session.drill.third=false;
    session.drill.second=true;
    if(id==="pipeline"){
      assert.throws(restore,/Invalid checkpoint/);
      session.drill.first=true;
      assert.throws(restore,/Invalid checkpoint/);
      session.drill.traffic=0;
    }
    assert.deepEqual(restore(),session);
  });
}
