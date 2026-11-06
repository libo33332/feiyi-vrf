import test from 'node:test';
import assert from 'node:assert/strict';
import {INITIAL,solve,advance,preset} from './model.mjs';
test('Total electrical power includes supply and return pumps',()=>{
  const running=solve({...structuredClone(INITIAL),wetness:1});
  assert.equal(running.totalPower,running.power.reduce((total,value)=>total+value,0)+running.pumpPower+running.returnPower);
  const stopped=structuredClone(INITIAL);preset(stopped,'stop');
  const draining=solve(stopped);
  assert.equal(draining.returnHz,30);assert.equal(draining.pumpHz,0);
  assert.equal(draining.totalPower,.18*(30/50)**3);
  assert.equal(draining.totalPower,draining.returnPower);
  advance(stopped,9);assert.equal(solve(stopped).totalPower,0);
});
test('Independent outdoor-unit permission controls only its water branch',()=>{const state={...structuredClone(INITIAL),wetness:1,units:[true,false,true]};const result=solve(state);assert.deepEqual(result.active,[true,false,true]);assert.equal(result.power[1],0);assert.equal(result.valves[1],0);assert.ok(result.drop>0&&result.intake>=result.wetBulb);});
test('Humid air prevents ineffective pre-cooling',()=>{const state=structuredClone(INITIAL);preset(state,'humid');assert.equal(solve(state).permit,false);assert.equal(solve(state).pumpHz,0);});
test('Water and flow protections override operating demand',()=>{for(const patch of [{water:8},{fault:'flow'},{mode:'heat'}]){const result=solve({...structuredClone(INITIAL),wetness:1,...patch});assert.equal(result.pumpHz,0);assert.ok(result.valves.every(value=>value===0));assert.equal(result.drop,0);}});
test('Cloud loss retains local operation and safety',()=>{const state={...structuredClone(INITIAL),cloud:false,wetness:1};assert.equal(solve(state).permit,true);state.water=8;assert.equal(solve(state).permit,false);});
test('Stop drains for a bounded interval and pause holds state',()=>{const state=structuredClone(INITIAL);preset(state,'stop');assert.equal(solve(state).returnPump,true);state.motion=false;advance(state,20);assert.equal(state.draining,true);state.motion=true;advance(state,9);assert.equal(state.draining,false);assert.equal(solve(state).returnPump,false);assert.equal(solve(state).totalPower,0);});
test('Pre-cooling grows with wetting and keeps energy comparison bounded',()=>{const state=structuredClone(INITIAL);const before=solve(state);for(let index=0;index<60;index++)advance(state,.1);const after=solve(state);assert.equal(before.drop,0);assert.ok(after.drop>0&&after.drop<=8);assert.ok(after.totalPower<after.basePower);for(const temperature of [20,28,35,44])for(const humidity of [15,40,70,95]){const result=solve({...state,temperature,humidity});assert.ok(result.intake>=result.wetBulb&&result.intake<=temperature);assert.ok(result.totalPower>=0);}});
test('Both pump VFDs follow demand with nonnegative affinity-law power',()=>{
 const low=solve({...structuredClone(INITIAL),wetness:1,temperature:30});
 const high=solve({...structuredClone(INITIAL),wetness:1,temperature:42});
 assert.ok(high.pumpHz>low.pumpHz);assert.ok(high.returnHz>low.returnHz);
 assert.equal(high.returnPower,.18*(high.returnHz/50)**3);
 assert.ok(high.pumpPower>=low.pumpPower&&high.returnPower>=low.returnPower);
});
