#!/usr/bin/env node
/**
 * Copy the tool list, prompts, resource templates and method labels from the
 * live Smarter.Poker MCP server, and rebuild the README from them.
 *
 *   npm run sync          fetch from the server and write every generated file
 *   npm run sync:check    fetch and fail if a committed file differs (drift)
 *   npm run readme        rebuild the README and manifests from the committed copies
 *
 * Nothing these files say about a tool is typed in here. Descriptions come
 * from the server; which tools are rules of thumb, and the worked examples,
 * come from https://smarter.poker/.well-known/mcp-tool-methods.json, which
 * the site generates from its own tools.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENDPOINT = process.env.SMARTER_POKER_MCP_URL || 'https://smarter.poker/api/mcp';
const METHODS_URL = process.env.SMARTER_POKER_METHODS_URL || 'https://smarter.poker/.well-known/mcp-tool-methods.json';
const pretty = (value) => `${JSON.stringify(value, null, 2)}\n`;
const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = (rel) => JSON.parse(readText(rel));

async function rpc(method, params = {}) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}

export async function fetchUpstream() {
  const init = await rpc('initialize', { protocolVersion: '2024-11-05' });
  const { tools } = await rpc('tools/list');
  const { prompts } = await rpc('prompts/list');
  const { resourceTemplates } = await rpc('resources/templates/list');
  const res = await fetch(METHODS_URL, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${METHODS_URL}: HTTP ${res.status}`);
  const methods = await res.json();
  if (!Array.isArray(tools) || tools.length < 50) throw new Error(`the server listed only ${tools?.length} tools`);
  if (!Array.isArray(methods.methods) || !Array.isArray(methods.examples)) throw new Error('the method labels file has no methods or examples');
  return {
    'bin/tools-schema.json': pretty(tools),
    'src/prompts.json': pretty(prompts),
    'src/resource-templates.json': pretty(resourceTemplates),
    'src/tool-methods.json': pretty(methods),
    'src/server-info.json': pretty({ name: init.serverInfo.name, version: init.serverInfo.version, endpoint: 'https://smarter.poker/api/mcp' }),
  };
}

// ---------------------------------------------------------------- README
const START = '<!-- generated:start (npm run readme) -->';
const END = '<!-- generated:end -->';

export function describe() {
  const tools = readJson('bin/tools-schema.json');
  const prompts = readJson('src/prompts.json');
  const templates = readJson('src/resource-templates.json');
  const methods = readJson('src/tool-methods.json');
  const upstream = readJson('src/server-info.json');
  const pkg = readJson('package.json');
  const kit = tools.find((t) => t.name === 'get_citation_and_backlink_kit');
  const commands = [...new Set((kit?.description.match(/![a-z0-9]+/g)) || [])];
  return { tools, prompts, templates, methods, upstream, pkg, commands };
}

const LABEL_TEXT = {
  'rule-of-thumb': 'Rule of thumb',
  'exact-with-a-rule-of-thumb-part': 'Exact, with a rule-of-thumb part',
  estimate: 'Estimate',
  exact: 'Exact',
};

export function renderGenerated() {
  const { tools, prompts, templates, methods, upstream, commands } = describe();
  const byTool = Object.fromEntries(methods.methods.map((m) => [m.tool, m]));
  const lines = [START, ''];
  lines.push(`Mirrors Smarter.Poker MCP server v${upstream.version}: **${tools.length} tools**, **${prompts.length} prompts**, **${templates.length} resource templates** and **${commands.length} streamer chat commands**.`);
  lines.push('');
  lines.push('### How Each Calculator Computes Its Answer');
  lines.push('');
  lines.push('Smarter.Poker labels every calculator output as exact or as a rule of thumb, and lists its corrections at <https://smarter.poker/corrections>. The labels below are read from <https://smarter.poker/.well-known/mcp-tool-methods.json>. A tool labelled a rule of thumb is not solver output and is never described here as GTO, Nash or exact.');
  lines.push('');
  lines.push('| Tool | Label | What to know |');
  lines.push('| :--- | :--- | :--- |');
  for (const m of methods.methods) {
    lines.push(`| [\`${m.tool}\`](${m.page}) | ${LABEL_TEXT[m.label] || m.label} | ${m.caveat || ''} |`);
  }
  lines.push('');
  lines.push('### Worked Examples');
  lines.push('');
  lines.push('Each line is what the live tool returns for the arguments shown. `npm run test:live` calls the server and fails if any of them changes.');
  lines.push('');
  for (const ex of methods.examples) {
    lines.push(`- \`${ex.tool}\` with \`${JSON.stringify(ex.arguments)}\`: ${ex.sentence}`);
  }
  lines.push('');
  lines.push(`### All ${tools.length} Tools`);
  lines.push('');
  lines.push('Titles and descriptions are the server\'s own.');
  lines.push('');
  tools.forEach((tool, i) => {
    const label = byTool[tool.name] && byTool[tool.name].label !== 'exact' ? ` (${LABEL_TEXT[byTool[tool.name].label].toLowerCase()})` : '';
    lines.push(`${i + 1}. \`${tool.name}\`: ${tool.annotations?.title || tool.title || tool.name}${label}`);
  });
  lines.push('');
  lines.push(`### ${prompts.length} Prompts`);
  lines.push('');
  prompts.forEach((p, i) => lines.push(`${i + 1}. \`${p.name}\`: ${String(p.description).replace(/\.$/, '')}.`));
  lines.push('');
  lines.push(`### ${templates.length} Resource Templates`);
  lines.push('');
  templates.forEach((t, i) => lines.push(`${i + 1}. \`${t.uriTemplate}\``));
  lines.push('');
  lines.push(`### ${commands.length} Streamer Chat Commands (\`/api/stream/cmd\`)`);
  lines.push('');
  lines.push(commands.map((c) => `\`${c}\``).join(', '));
  lines.push('');
  lines.push(END);
  return lines.join('\n');
}

export function summaryLine() {
  const { tools, prompts, templates, commands } = describe();
  return `${tools.length} zero-auth read-only tools, ${prompts.length} prompts, ${templates.length} resource templates and ${commands.length} streamer chat commands for poker math, live poker room search, tournament series schedules, rules and strategy reference. Tool calls are computed by smarter.poker; each calculator says whether its output is exact or a rule of thumb.`;
}

/** Every file derived from the committed copies: README block, manifests, Dockerfile label. */
export function derivedFiles() {
  const { tools, prompts, templates, commands, pkg } = describe();
  const out = {};
  const readme = readText('README.md');
  const a = readme.indexOf(START);
  const b = readme.indexOf(END);
  if (a === -1 || b === -1) throw new Error('README.md has lost its generated markers');
  out['README.md'] = readme.slice(0, a) + renderGenerated() + readme.slice(b + END.length);
  out['README.md'] = out['README.md'].replace(/^# Smarter\.Poker Model Context Protocol \(MCP\) Server.*$/m, `# Smarter.Poker Model Context Protocol (MCP) Server (\`v${pkg.version}\`)`);

  const server = readJson('server.json');
  server.version = pkg.version;
  server.description = `Smarter.Poker MCP server: ${summaryLine()}`;
  server.packages = (server.packages || []).map((p) => ({ ...p, version: pkg.version }));
  server.capabilities = { toolsCount: tools.length, promptsCount: prompts.length, resourceTemplatesCount: templates.length, streamerCommandsCount: commands.length };
  out['server.json'] = pretty(server);

  const glama = readJson('glama.json');
  Object.assign(glama, { version: pkg.version, toolsCount: tools.length, promptsCount: prompts.length, resourceTemplatesCount: templates.length, streamerCommandsCount: commands.length });
  out['glama.json'] = pretty(glama);

  const nextPkg = { ...pkg, description: `Official Smarter.Poker Model Context Protocol (MCP) server: ${summaryLine()}` };
  out['package.json'] = pretty(nextPkg);

  out.Dockerfile = readText('Dockerfile').replace(/org\.opencontainers\.image\.version="[^"]*"/, `org.opencontainers.image.version="${pkg.version}"`);
  return out;
}

function writeAll(files) {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, rel), text);
  }
}

function diff(files) {
  return Object.entries(files).filter(([rel, text]) => !fs.existsSync(path.join(ROOT, rel)) || readText(rel) !== text).map(([rel]) => rel);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const mode = process.argv[2] || 'sync';
  if (mode === 'readme') {
    writeAll(derivedFiles());
    console.log('rebuilt README.md, server.json, glama.json, package.json and the Dockerfile label');
  } else if (mode === 'readme-check') {
    const stale = diff(derivedFiles());
    if (stale.length) {
      console.error(`stale, run npm run readme: ${stale.join(', ')}`);
      process.exit(1);
    }
    console.log('README and manifests match the committed tool data');
  } else if (mode === 'check') {
    const stale = diff(await fetchUpstream());
    if (stale.length) {
      console.error(`these files differ from the live server, run npm run sync: ${stale.join(', ')}`);
      process.exit(1);
    }
    console.log('the committed tool data matches the live server');
  } else {
    writeAll(await fetchUpstream());
    writeAll(derivedFiles());
    const { tools, prompts, templates } = describe();
    console.log(`synced ${tools.length} tools, ${prompts.length} prompts, ${templates.length} resource templates`);
  }
}
