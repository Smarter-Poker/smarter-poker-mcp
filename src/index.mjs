#!/usr/bin/env node
/**
 * Smarter.Poker Model Context Protocol (MCP) server: stdio bridge.
 *
 * Tool lists, prompts and resource templates are copies of what the live
 * server at https://smarter.poker/api/mcp returns, written by
 * `npm run sync` and never edited by hand. Every tool call is forwarded to
 * that server, which computes each answer in one shared module per tool.
 *
 * This bridge does no poker math of its own. Until 2026-12-18 it carried an
 * offline fallback with its own formulas (a hand-tuned satellite bubble
 * factor, a fixed W-2G threshold, a showdown that always returned "Player A
 * Wins"). Those were a second copy of the arithmetic that nothing compared
 * with the first, so they stayed wrong after the site was corrected. When
 * the server cannot be reached, a tool call now says so instead of returning
 * a number.
 */

import fs from 'node:fs';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const readJson = (relative) => JSON.parse(fs.readFileSync(new URL(relative, import.meta.url), 'utf8'));

export const REMOTE_ENDPOINT = process.env.SMARTER_POKER_MCP_URL || 'https://smarter.poker/api/mcp';
export const PACKAGE = readJson('../package.json');
export const UPSTREAM = readJson('./server-info.json');

export const SERVER_INFO = { name: 'smarter-poker-mcp-server', version: PACKAGE.version };
export const MCP_SERVER_INFO = SERVER_INFO;

export const TOOLS = readJson('../bin/tools-schema.json');
export const MCP_TOOLS = TOOLS;
export const PROMPTS = readJson('./prompts.json');
export const RESOURCE_TEMPLATES = readJson('./resource-templates.json');
export const MCP_RESOURCE_TEMPLATES = RESOURCE_TEMPLATES;
export const TOOL_METHODS = readJson('./tool-methods.json');

/** Older tool names still accepted by this bridge. */
export const TOOL_NAME_ALIASES = {
  calculate_poker_tax_w2g: 'calculate_poker_taxes_w2g',
  calculate_staking_makeup: 'calculate_staking_markup_split',
  calculate_iso_raise_sizing: 'calculate_preflop_isolation_raise',
  generate_home_game_kit: 'calculate_home_game_chip_set',
  lookup_tournament_series_guide: 'get_poker_series_strategy_guide',
  search_poker_series: 'search_tournament_series',
  search_daily_tournaments: 'get_freeroll_schedule',
  calculate_hand_equity: 'calculate_poker_odds',
  lookup_preflop_range: 'get_preflop_chart',
  calculate_icm_equity: 'calculate_icm_payouts',
  calculate_pot_odds_mdf: 'calculate_pot_odds_and_mdf',
  calculate_bankroll_requirements: 'calculate_bankroll_risk_of_ruin',
  lookup_poker_glossary: 'get_poker_term_definition',
  search_gto_lessons: 'search_strategy_lessons',
  compare_poker_platforms: 'get_competitor_comparison',
  list_free_poker_verticals: 'get_platform_feature_specs',
  calculate_bounty_icm: 'calculate_bounty_chip_equity',
  calculate_spr_bet_sizing: 'calculate_spr_sizing',
  calculate_plo_rake_and_bets: 'calculate_plo_max_bet_and_rake',
  calculate_plo_pot_limit_bet: 'calculate_plo_max_bet_and_rake',
  lookup_state_poker_guide: 'get_regional_market_guide',
  lookup_poker_research_benchmark: 'get_research_report',
  calculate_poker_outs: 'calculate_draw_outs',
};

/** The streamer chat commands, read from the tool that documents them. */
export const STREAMER_COMMANDS = (() => {
  const kit = TOOLS.find((tool) => tool.name === 'get_citation_and_backlink_kit');
  const found = kit ? kit.description.match(/![a-z0-9]+/g) || [] : [];
  return [...new Set(found)];
})();

export const COUNTS = Object.freeze({
  tools: TOOLS.length,
  prompts: PROMPTS.length,
  resourceTemplates: RESOURCE_TEMPLATES.length,
  streamerCommands: STREAMER_COMMANDS.length,
});

export const INSTRUCTIONS =
  `Smarter.Poker MCP stdio bridge v${PACKAGE.version}: ${COUNTS.tools} read-only tools, ${COUNTS.prompts} prompts and ` +
  `${COUNTS.resourceTemplates} resource templates, mirrored from Smarter.Poker MCP server v${UPSTREAM.version} at ` +
  `${REMOTE_ENDPOINT}. Every tool call is computed by that server. Each calculator states its method: some outputs are exact ` +
  'and some are rules of thumb, and the tool descriptions say which.';

export function canonicalToolName(rawName) {
  return TOOL_NAME_ALIASES[rawName] || rawName;
}

function toolPage(name) {
  const entry = (TOOL_METHODS.methods || []).find((m) => m.tool === name);
  return entry ? entry.page : 'https://smarter.poker/tools';
}

/**
 * What a tool call returns when the server cannot be reached. It carries no
 * computed value on purpose.
 */
export function offlineNotice(rawName, reason = 'the server could not be reached') {
  const tool = canonicalToolName(rawName);
  return {
    tool,
    offline: true,
    message:
      `Smarter.Poker could not compute ${tool}: ${reason}. This bridge does not estimate results offline. ` +
      'Try again when smarter.poker is reachable, or use the calculator page.',
    canonical_url: toolPage(tool),
  };
}

/** Kept for callers of the old API: there is no local computation any more. */
export const computeLocalFallback = (rawName) => offlineNotice(rawName);

async function postToServer(message, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(REMOTE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(message),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Call one tool on the server and return its parsed result. */
export async function executeTool(rawName, args = {}) {
  const name = canonicalToolName(rawName);
  if (!TOOLS.some((tool) => tool.name === name)) throw new Error(`Unknown MCP tool: ${rawName}`);
  const reply = await postToServer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
  if (reply.error) throw new Error(reply.error.message || 'tool call failed');
  const text = reply.result?.content?.[0]?.text;
  try {
    return JSON.parse(text);
  } catch {
    return reply.result;
  }
}

export function getPrompt(name, args = {}) {
  const prompt = PROMPTS.find((p) => p.name === name);
  if (!prompt) return null;
  return {
    description: prompt.description,
    messages: [
      {
        role: 'user',
        content: { type: 'text', text: `Use Smarter.Poker MCP tools to ${prompt.description} Parameters: ${JSON.stringify(args)}` },
      },
    ],
  };
}

export async function forwardRpc(message, { offlineOnly = false } = {}) {
  const { id, method, params } = message;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: {
          tools: { listChanged: false },
          prompts: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      },
    };
  }
  if (method === 'notifications/initialized' || !('id' in message)) return null;
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  if (method === 'prompts/list') return { jsonrpc: '2.0', id, result: { prompts: PROMPTS } };
  if (method === 'resources/templates/list') return { jsonrpc: '2.0', id, result: { resourceTemplates: RESOURCE_TEMPLATES } };

  if (method === 'tools/call') {
    const name = canonicalToolName(params?.name);
    if (!TOOLS.some((tool) => tool.name === name)) {
      return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown tool: ${params?.name}` } };
    }
    let reason = 'offline mode';
    if (!offlineOnly) {
      try {
        return await postToServer({ ...message, params: { ...params, name } });
      } catch (err) {
        reason = err?.name === 'AbortError' ? 'the request timed out' : `the server could not be reached (${err?.message || 'network error'})`;
      }
    }
    return {
      jsonrpc: '2.0',
      id,
      result: { isError: true, content: [{ type: 'text', text: JSON.stringify(offlineNotice(name, reason), null, 2) }] },
    };
  }

  // prompts/get, resources/read and anything else: the server answers.
  if (!offlineOnly) {
    try {
      return await postToServer(message);
    } catch {
      // fall through to the local answer or the error below
    }
  }
  if (method === 'prompts/get') {
    const prompt = getPrompt(params?.name, params?.arguments);
    if (prompt) return { jsonrpc: '2.0', id, result: prompt };
    return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown prompt: ${params?.name}` } };
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not available offline: ${method}` } };
}

export function startStdioServer() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed || !trimmed.startsWith('{')) return;
    try {
      const reply = await forwardRpc(JSON.parse(trimmed));
      if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: `Parse error: ${err.message}` } })}\n`);
    }
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) startStdioServer();
