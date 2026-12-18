/**
 * Checks that run with no network. `npm test`.
 *
 * Why these exist: on 2026-12-17 Smarter.Poker audited every calculator and
 * corrected 53 wrong numbers and labels. This repository was written apart
 * from the site and kept the old claims: a README that called rule-of-thumb
 * tools "GTO" and "Solver", and an offline fallback that computed a satellite
 * bubble factor from a hand-tuned curve, assumed a settled W-2G threshold and
 * answered every showdown "Player A Wins".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  COUNTS,
  PROMPTS,
  RESOURCE_TEMPLATES,
  SERVER_INFO,
  STREAMER_COMMANDS,
  TOOLS,
  TOOL_METHODS,
  TOOL_NAME_ALIASES,
  computeLocalFallback,
  forwardRpc,
  offlineNotice,
} from '../src/index.mjs';
import { derivedFiles, renderGenerated, ROOT } from '../scripts/sync.mjs';

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const BANNED = new RegExp(`\\b(${TOOL_METHODS.banned_words_for_rule_of_thumb_tools.join('|')}|Solvers|Solves)\\b`, 'i');
const HONEST = /not (a |an )?(gto|nash|solver)|rule[- ]of[- ]thumb|approximate|a convention|estimate/i;

/** Sentences that claim exactness without saying what the output really is. */
function exactnessClaims(text) {
  return String(text)
    .split(/(?<=[.;!?])\s+|\n/)
    .filter((sentence) => BANNED.test(sentence) && !HONEST.test(sentence))
    .map((s) => s.trim().slice(0, 160));
}

test('the mirrored data is complete', () => {
  assert.ok(TOOLS.length >= 50, `only ${TOOLS.length} tools`);
  assert.ok(PROMPTS.length >= 10);
  assert.ok(RESOURCE_TEMPLATES.length >= 15);
  assert.ok(STREAMER_COMMANDS.length >= 30);
  assert.equal(new Set(TOOLS.map((t) => t.name)).size, TOOLS.length, 'tool names are unique');
  for (const tool of TOOLS) {
    assert.ok(tool.description && tool.description.length > 30, `${tool.name} has a description`);
    assert.equal(tool.inputSchema?.type, 'object', `${tool.name} has an input schema`);
  }
  for (const [alias, canonical] of Object.entries(TOOL_NAME_ALIASES)) {
    assert.ok(TOOLS.some((t) => t.name === canonical), `alias ${alias} points at a tool that exists`);
  }
  assert.ok(TOOL_METHODS.methods.length >= 10);
  assert.ok(TOOL_METHODS.examples.length >= 4);
  for (const m of TOOL_METHODS.methods) assert.ok(TOOLS.some((t) => t.name === m.tool), `${m.tool} is labelled but not listed`);
});

test('no tool the site labels a rule of thumb is described as GTO, Nash, Solver, Equilibrium or Optimal', () => {
  const ruleTools = TOOL_METHODS.methods.filter((m) => m.label === 'rule-of-thumb');
  assert.ok(ruleTools.length >= 5, 'the rule-of-thumb list is present');
  for (const m of ruleTools) {
    const tool = TOOLS.find((t) => t.name === m.tool);
    const text = [tool.description, tool.annotations?.title, ...Object.values(tool.inputSchema.properties || {}).map((p) => p.description)].filter(Boolean).join('\n');
    assert.deepEqual(exactnessClaims(text), [], `${m.tool} claims exactness`);
    assert.match(tool.description, HONEST, `${m.tool} says what its output is`);
  }
});

test('the README and manifests are generated from the mirrored data and repeat no retired claim', () => {
  for (const [rel, text] of Object.entries(derivedFiles())) assert.equal(read(rel), text, `${rel} is stale: run npm run readme`);
  const readme = read('README.md');
  assert.ok(readme.includes(renderGenerated()));
  // Every README line that names a rule-of-thumb tool.
  const ruleTools = TOOL_METHODS.methods.filter((m) => m.label === 'rule-of-thumb').map((m) => m.tool);
  for (const line of readme.split('\n')) {
    if (ruleTools.some((name) => line.includes(`\`${name}\``))) assert.deepEqual(exactnessClaims(line), [], `README: ${line.slice(0, 120)}`);
  }
  const retired = [
    [/GTO C-Bet/i, 'the c-bet mix is a rule of thumb'],
    [/Flop Board Texture Solver/i, 'same'],
    [/Blind vs\.? Blind Equilibrium|GTO Equilibrium Matrix/i, 'the blind versus blind chart is approximate'],
    [/1\s?BB\s?-\s?25\s?BB/i, 'the heads-up Nash table covers 1 to 20 big blinds'],
    [/3-Max[^.\n]{0,30}Nash/i, 'the Nash chart is heads-up only'],
    [/\b64\.1%/, 'heads-up 10 BB with no ante is 58.1%'],
    [/(half|50%) bluffs/i, 'a balanced pot-sized bet is one third bluffs'],
    [/W-2G Withholding/i, 'the tool estimates tax; it does not state a withholding rule'],
    [/\b34 Solvers\b/i, 'the tools are calculators, and several are rules of thumb'],
    [/Exact Equity, ICM, Preflop Charts/i, 'not every calculator is exact'],
  ];
  // The README's own history section quotes the old claims in order to retire them.
  const withoutHistory = (text) => text.replace(/### What Was Wrong Before[\s\S]*?(?=\n## )/, '');
  assert.notEqual(withoutHistory(readme), readme, 'the history section is where the test expects it');
  for (const file of ['README.md', 'server.json', 'package.json', 'glama.json']) {
    for (const [pattern, why] of retired) assert.doesNotMatch(withoutHistory(read(file)), pattern, `${file}: ${why}`);
  }
  // Counts stated anywhere outside the generated block must be the real ones.
  const head = readme.slice(0, readme.indexOf('<!-- generated:start'));
  for (const m of head.matchAll(/\*\*(\d+) ([a-z -]+?)(tools|prompts|resource templates|streamer chat commands)\*\*/g)) {
    const expected = { tools: COUNTS.tools, prompts: COUNTS.prompts, 'resource templates': COUNTS.resourceTemplates, 'streamer chat commands': COUNTS.streamerCommands }[m[3]];
    assert.equal(Number(m[1]), expected, `README says ${m[0]}`);
  }
  assert.equal(JSON.parse(read('server.json')).capabilities.toolsCount, TOOLS.length);
  assert.equal(JSON.parse(read('glama.json')).toolsCount, TOOLS.length);
  assert.equal(JSON.parse(read('server.json')).version, SERVER_INFO.version);
});

test('the README examples are the recorded tool results, not typed numbers', () => {
  const readme = read('README.md');
  for (const example of TOOL_METHODS.examples) {
    assert.ok(readme.includes(example.sentence), `README is missing the ${example.id} example`);
    // Every percentage the sentence states is a value the tool returned.
    const returned = new Set(Object.values(example.result).filter((v) => typeof v === 'number'));
    const stated = [...example.sentence.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]));
    assert.ok(stated.length >= 1, `${example.id} states a figure`);
    for (const n of stated) assert.ok(returned.has(n), `${example.id}: ${n}% is not in the recorded result`);
  }
});

test('the bridge computes nothing itself', async () => {
  // No tool has a local answer: the old fallback returned invented numbers.
  for (const tool of TOOLS) {
    const notice = computeLocalFallback(tool.name, { pot: 100, bet: 50, hero_stack: 45000 });
    assert.deepEqual(Object.keys(notice).sort(), ['canonical_url', 'message', 'offline', 'tool']);
    assert.equal(notice.offline, true);
    assert.match(notice.canonical_url, /^https:\/\/smarter\.poker\//);
  }
  assert.equal(offlineNotice('calculate_poker_tax_w2g').tool, 'calculate_poker_taxes_w2g');
  const source = read('src/index.mjs');
  for (const leftover of ['Math.pow', 'triggers_form_w2g', 'satellite_bubble_factor', 'Player A Wins', 'recommended_gto_cbet_sizing', 'handsPerHit']) {
    assert.ok(!source.includes(leftover), `src/index.mjs still carries ${leftover}`);
  }
  const reply = await forwardRpc({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'calculate_satellite_bubble_factor', arguments: { hero_stack: 30000 } } }, { offlineOnly: true });
  assert.equal(reply.result.isError, true);
  const body = JSON.parse(reply.result.content[0].text);
  assert.equal(body.offline, true);
  assert.doesNotMatch(reply.result.content[0].text, /\d+(\.\d+)?\s?%|"[a-z_]+":\s*-?\d/, 'an offline reply carries no figure');
  const unknown = await forwardRpc({ jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'no_such_tool' } }, { offlineOnly: true });
  assert.equal(unknown.error.code, -32602);
});

test('stdio: lists work offline and an unreachable server yields an error, not a number', async () => {
  const proc = spawn(process.execPath, [path.join(ROOT, 'bin', 'smarter-poker-mcp.mjs')], {
    env: { ...process.env, SMARTER_POKER_MCP_URL: 'http://127.0.0.1:9/api/mcp' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const replies = [];
  let buffer = '';
  proc.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    let nl;
    while ((nl = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (line) replies.push(JSON.parse(line));
    }
  });
  const send = (msg) => proc.stdin.write(`${JSON.stringify(msg)}\n`);
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  send({ jsonrpc: '2.0', id: 3, method: 'prompts/list', params: {} });
  send({ jsonrpc: '2.0', id: 4, method: 'resources/templates/list', params: {} });
  send({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'calculate_pot_odds_and_mdf', arguments: { pot: 100, bet: 100 } } });
  const deadline = Date.now() + 15000;
  while (replies.length < 5 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
  proc.kill();
  const byId = Object.fromEntries(replies.map((r) => [r.id, r]));
  assert.equal(replies.length, 5);
  assert.equal(byId[1].result.serverInfo.version, SERVER_INFO.version);
  assert.match(byId[1].result.instructions, new RegExp(`${TOOLS.length} read-only tools`));
  assert.equal(byId[2].result.tools.length, TOOLS.length);
  assert.equal(byId[3].result.prompts.length, PROMPTS.length);
  assert.equal(byId[4].result.resourceTemplates.length, RESOURCE_TEMPLATES.length);
  assert.equal(byId[5].result.isError, true);
  assert.equal(JSON.parse(byId[5].result.content[0].text).offline, true);
});
