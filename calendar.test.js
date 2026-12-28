import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { calculate } from './chart.js';
import { solarTerms } from './solar.js';

const a = {birthDate:'2027-02-04', timeZone:'UTC', longitude:0};
const at = birthTime => calculate({...a,birthTime}).candidates[0];

test('Li Chun and all twelve month boundaries', () => {
  assert.equal(at('01:45').yearPillar,'Bing-Wu');
  assert.equal(at('01:47').yearPillar,'Ding-Wei');
  const terms = solarTerms(2027);
  assert.equal(new Date(terms[2].utc).toISOString().slice(0,16),'2027-02-04T01:46');
  for (const {utc} of terms.filter((_,i) => i%2 === 0)) {
    function row(delta) {
      const iso = new Date(utc+delta).toISOString();
      return calculate({...a,birthDate:iso.slice(0,10),birthTime:iso.slice(11,16)}).candidates[0];
    }
    assert.notEqual(row(-60000).monthPillar,row(60000).monthPillar);
  }
});
test('unknown hour preserves year, month and day alternatives', () => {
  const result = calculate(a);
  assert.equal(result.mode,'3-pillar');
  assert.ok(result.provisional);
  assert.ok(result.candidates.every(x=>x.hourPillar === null));
  for (const axis of ['yearPillar','monthPillar','dayPillar'])
    assert.equal(new Set(result.candidates.map(x=>x[axis])).size,2);
});
test('reject invalid dates, locations and ambiguous local times', () => {
  for (const patch of [{birthDate:'2027-02-29'},{timeZone:'Unknown/City'},{longitude:181},{birthTime:'24:00'}])
    assert.throws(()=>calculate({...a,...patch}));
  for (const [timeZone,birthDate,birthTime] of [
    ['America/New_York','2024-03-10','02:30'],['America/New_York','2024-11-03','01:30'],
    ['Australia/Sydney','2024-10-06','02:30'],['Australia/Sydney','2024-04-07','02:30']
  ]) assert.throws(()=>calculate({timeZone,birthDate,birthTime,longitude:0}),/clock change/);
});
test('longitude shifts solar midnight and the hour', () => {
  const row = longitude => calculate({...a,birthTime:'00:30',longitude}).candidates[0];
  assert.notEqual(row(-30).dayPillar,row(30).dayPillar);
  assert.notEqual(row(-30).hourPillar,row(30).hourPillar);
});
test('real stdio tools, errors and recovery across host zones', async () => {
  const outputs = [];
  for (const TZ of ['UTC','Asia/Shanghai','America/Los_Angeles']) {
    const client = new Client({name:'calendar-test',version:'1'});
    await client.connect(new StdioClientTransport({command:process.execPath,args:['server.js'],env:{TZ}}));
    try {
      assert.equal((await client.listTools()).tools.length,3);
      const call = (name,args) => client.callTool({name,arguments:args});
      for (const patch of [{longitude:-181},{birthDate:'2027-02-29'},{timeZone:'Missing/Zone'}])
        assert.equal((await call('calculate_bazi_chart',{...a,...patch})).isError,true);
      const chart = await call('calculate_bazi_chart',a);
      const terms = await call('get_solar_term_boundary',{year:2027});
      const pair = await call('compare_bazi_charts',{a,b:{...a,birthTime:'01:47'}});
      assert.deepEqual(chart.structuredContent,calculate(a));
      assert.equal(terms.structuredContent.terms.length,24);
      assert.ok(pair.structuredContent.pairs.every(p=>p.comparison.length===3));
      outputs.push(JSON.stringify([chart,terms,pair]));
    } finally { await client.close(); }
  }
  assert.equal(new Set(outputs).size,1);
});
