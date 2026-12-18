/**
 * Checks against the live server. `npm run test:live`.
 *
 * They fail when this repository has drifted from smarter.poker: a tool
 * description changed there, or a worked example no longer returns the number
 * the README shows. Fix with `npm run sync`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { TOOLS, TOOL_METHODS, executeTool, forwardRpc } from '../src/index.mjs';
import { fetchUpstream, ROOT } from '../scripts/sync.mjs';

const pick = (object, dotted) => dotted.split('.').reduce((value, key) => (value == null ? undefined : value[key]), object);

test('the committed tool list, prompts, templates and method labels equal the live server', async () => {
  const live = await fetchUpstream();
  for (const [rel, text] of Object.entries(live)) {
    assert.equal(fs.readFileSync(path.join(ROOT, rel), 'utf8'), text, `${rel} differs from the live server: run npm run sync`);
  }
});

test('every worked example in the README is what the live tool returns', async () => {
  assert.ok(TOOL_METHODS.examples.length >= 4);
  for (const example of TOOL_METHODS.examples) {
    const result = await executeTool(example.tool, example.arguments);
    for (const [field, expected] of Object.entries(example.result)) {
      assert.deepEqual(pick(result, field), expected, `${example.id}: ${field}`);
    }
  }
});

test('a forwarded call returns the server answer with its method', async () => {
  const reply = await forwardRpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'calculate_poker_odds', arguments: { hands: ['AhKd', '2c2s'] } } });
  assert.ok(!reply.result.isError);
  const body = JSON.parse(reply.result.content[0].text);
  assert.equal(body.method, 'exact');
  assert.ok(TOOLS.some((t) => t.name === 'calculate_poker_odds'));
});
