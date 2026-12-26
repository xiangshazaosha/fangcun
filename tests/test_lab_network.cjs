/* All 76 matchings of six terminals, including partial, bypassed, isolated and shorted.
   Reference truth comes from component-level connectivity, not the runtime's path walker. */
const assert = require('node:assert/strict');
const {solve} = require('../.agents/skills/fangcun/assets/labs/circuit.js');

function matchings(keys) {
  if (!keys.length) return [[]];
  const [head,...rest]=keys;
  const out=matchings(rest);
  for (const tail of rest) {
    for (const sub of matchings(rest.filter(k=>k!==tail))) out.push([[head,tail], ...sub]);
  }
  return out;
}
const cases=matchings([...'pnabcd']);
assert.equal(cases.length,76);
let count=0;
for (const wires of cases) {
  const connected=(a,b)=>wires.some(pair=>pair.includes(a)&&pair.includes(b));
  const linked=(port,set)=>[...set].some(other=>connected(port,other));
  for (const closed of [false,true]) {
    let state='open';
    if (connected('p','n') || closed && linked('p','cd') && linked('n','cd')) state='trip';
    else if (linked('p','ab') && linked('n','ab')) state='bypass';
    else if (closed && wires.length===3 && !['pn','ab','cd'].some(k=>connected(...k))) state='series';
    const flowing=['series','bypass'].includes(state);
    for(const [volts,ohms] of [[1,100],[6,12],[9,10]]) {
      for(const edges of [wires,wires.map(([a,b])=>[b,a]).reverse()]) {
        const result=solve(edges,closed,volts,ohms);
        assert.equal(result.state,state,JSON.stringify({edges,closed}));
        assert.equal(result.amps,flowing?volts/ohms:0);
        assert(Math.abs(result.watts-(flowing?volts*volts/ohms:0))<1e-10);
        if (flowing) {
          let previous='p';
          assert.equal(result.route.length,state==='series'?5:3);
          for(const e of result.route) {
            assert.equal(e.from,previous);
            previous=e.node;
            const pair=e.wire==='load'?['a','b']:e.wire==='switch'?['c','d']:edges[e.wire];
            assert(pair.includes(e.from)&&pair.includes(e.node)&&e.from!==e.node);
          }
          assert.equal(previous,'n');
        } else assert.deepEqual(result.route,[]);
        count++;
      }
    }
  }
}
console.log('PASS: '+count+' DC checks including every wiring topology, reverse orientation, switch states, currents and powers.');
