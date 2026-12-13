import test from 'node:test';
import assert from 'node:assert/strict';
import {visits,pairs,rank} from '../web/snow-pairs.mjs';

test('survey visits use actual days and skip flags or missing depths',()=>{
 const rows=visits({readings:[["2000-03-31","04-01",0,2,""],["2002-04-01","04-01",2,4,"X"],
  ["2003-04-01","04-01",null,3,""],["2004-03-01","03-01",9,2,""]]},"04-01");
 assert.equal(rows.length,1);
 const station={start:rows[0].day,days:[21,50]};
 assert.equal(pairs(rows,station)[0].gap,-21);
 assert.equal(pairs(rows,{...station,days:[null,5]}).length,0);
});
test('ties prefer more visits, opposite differences never cancel',()=>{
 const ranked=rank([{depth:10,day:0},{depth:10,day:1}],{
   x:{start:0,days:[0,20]},y:{start:0,days:[11]},z:{start:0,days:[11,9]}});
 assert.deepEqual(ranked.map(r=>r.id),['z','y','x']);
 assert.equal(ranked[2].distance,10);
});
