import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {featuredMelt, matches, meltLink, openMelt, optionsFor, recordLink, waterComparison} from '../web/melt-model.mjs';
import {surveyYear} from '../web/model.mjs';

const a = ['1952-01-25','02-01',315,643,''];
const b = ['1972-01-31','02-01',315,1273,''];
const manual = readings => ({name:'Grouse Mountain',mode:'Manual survey',readings});
const course = manual([b,a]);

test('Two equal depths at Grouse have different water levels and litres per square metre',()=>{
  const [pair] = matches('3A01',course);
  assert.equal(pair.id,featuredMelt);
  assert.equal(pair.gap,630);
  assert.equal(pair.sameDay,false);
  const {levels,greater,densities} = waterComparison(pair);
  assert.equal(greater,b);
  assert.deepEqual(densities.map(Math.round),[204,404]);
  assert.deepEqual(levels.map(n=>n.toFixed(2)),['20.41','40.41']);
  assert.equal(meltLink(pair,true,false),'?melt='+featuredMelt+'#melt');
  assert.equal(recordLink('3A01',a),'?station=3A01&period=02-01&year=1952&metric=3#winters');
});

test('Compare only positive, unflagged and unique observations at the same site, depth and period',()=>{
  for (const bad of [
    {1:'03-01'}, {2:315.1}, {2:0}, {2:null}, {3:0}, {3:null}, {3:Infinity},
    {3:157}, {3:1891}, {4:'E'}, {0:'1952-01-28'}
  ]) assert.deepEqual(matches('3A01',manual([a,Object.assign([...b],bad)])),[]);
  assert.deepEqual(matches('3A01',manual([a,b,['1952-01-26',...a.slice(1)]])),[]);
  assert.deepEqual(matches('3A01',{...course,mode:'Automated station'}),[]);
  assert.deepEqual(optionsFor({one:manual([a]),two:manual([b])}),[]);
});

test('Exact dates, ties, density boundaries and multiple choices within one course',()=>{
  const readings = [100,100,1200].map((mm,i)=>[String(2020+i)+'-02-01','02-01',200,mm,'']);
  const group = matches('ABC',manual(readings));
  assert.deepEqual(group.map(p=>p.gap),[1100,1100,0]);
  assert.ok(group.every(p=>p.sameDay));
  assert.equal(waterComparison(group.at(-1)).greater,null);
  assert.equal(meltLink(group[0],false,true),'?melt=ABC.2020-02-01.2022-02-01&step=snow&same=1#melt');
});

test('A December reading for January stays with the following survey year',()=>{
  const dec = ['2009-12-30','01-01',100,310,''];
  const jan = ['2010-01-01','01-01',100,325,''];
  assert.equal(surveyYear(dec),2010);
  assert.deepEqual(matches('ABC',manual([dec,jan])),[]);
  assert.match(recordLink('ABC',dec),/year=2010/);
});

test('A missing selection can recover to the featured pair, another valid pair or no panel',()=>{
  assert.equal(openMelt(optionsFor({'3A01':course}),'<removed>').id,featuredMelt);
  assert.equal(openMelt(optionsFor({other:course}),featuredMelt).site,'other');
  assert.equal(openMelt([],featuredMelt),undefined);
});

test('Every live archive pair links to distinct winters and its own unambiguous readings',()=>{
  const courses = JSON.parse(gunzipSync(readFileSync(new URL('../web/records.json.gz',import.meta.url))));
  const pairs = optionsFor(courses).flatMap(c=>c.pairs);
  assert.ok(pairs.length>10000);
  assert.equal(new Set(pairs.map(r=>r.id)).size,pairs.length);
  for (const p of pairs) {
    assert.notEqual(surveyYear(p.a),surveyYear(p.b));
    assert.equal(p.a[2],p.b[2]);
    assert.equal(p.a[1],p.b[1]);
    assert.equal(p.gap,Math.abs(p.a[3]-p.b[3]));
    assert.ok(waterComparison(p).levels.every(x=>x>=5 && x<=60));
  }
});
