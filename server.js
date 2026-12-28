#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { birth, calculate, year } from './chart.js';
import { solarTerms } from './solar.js';

const server = new McpServer({name: 'fourthpillar-bazi-mcp', version: '1.0.0'});
function register(name, description, inputSchema, run) {
  server.registerTool(name, {
    description, inputSchema,
    annotations: {readOnlyHint: true, destructiveHint: false, openWorldHint: false}
  }, async args => {
    try {
      const result = run(args);
      return {content: [{type: 'text', text: JSON.stringify(result)}], structuredContent: result};
    } catch (error) {
      const message = error instanceof RangeError ? error.message : 'Check the date, zone and longitude.';
      return {isError: true, content: [{type: 'text', text: message}]};
    }
  });
}

register('calculate_bazi_chart', 'Compute solar pillars. If provisional, keep all alternatives until the time is known.', birth, calculate);
register('get_solar_term_boundary', 'List 24 solar terms in UTC. A jie opens a solar month.', z.strictObject({year}), ({year}) => ({
  terms: solarTerms(year).map(({name, longitude, utc}, index) => ({
    name, longitude, utc: new Date(utc).toISOString(), jie: index % 2 === 0
  }))
}));
register('compare_bazi_charts', 'Compare corresponding stems and branches for every pair of candidates.', z.strictObject({a: birth, b: birth}), ({a,b}) => {
  const left = calculate(a);
  const right = calculate(b);
  const axes = ['yearPillar', 'monthPillar', 'dayPillar'];
  if (left.mode === '4-pillar' && right.mode === '4-pillar') axes.push('hourPillar');
  return {
    left, right,
    pairs: left.candidates.flatMap((x,i) => right.candidates.map((y,j) => ({
      leftIndex: i, rightIndex: j,
      comparison: axes.map(axis => {
        const [sx,bx] = x[axis].split('-');
        const [sy,by] = y[axis].split('-');
        return {axis, sameStem: sx === sy, sameBranch: bx === by};
      })
    })))
  };
});
await server.connect(new StdioServerTransport());
