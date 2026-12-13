import {test} from 'node:test';
import assert from 'node:assert/strict';
import {joinSpring,peaks,labels} from '../web/river-model.mjs';
test('missing days remain gaps and flow flags survive',()=>{
 const r=joinSpring({readings:[['2000-03-01','',null,0,''],['2000-03-02','',null,3,''],['2000-03-03','',null,8,'flag']]},
 {readings:[['2000-03-01',8],['2000-03-02',8],['1999-03-01',9]],flags:{'2000-03-01':'Estimated'}});
 assert.equal(r.length,1);assert.equal(r[0].shared,2);
 assert.equal(r[0].days[0].flag,'Estimated');
 assert.equal(r[0].days[2].snow,null);
 assert.equal(labels.length,153);
 assert.deepEqual(peaks(r[0]),{pack:1,river:0,gap:-1});
});
