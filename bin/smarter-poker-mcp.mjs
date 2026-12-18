#!/usr/bin/env node
/**
 * Smarter.Poker Model Context Protocol (MCP) server: stdio entry point.
 *
 * Connects local MCP clients (Claude Desktop, Cursor, Windsurf, VS Code, Zed)
 * and Docker introspection runners (Glama, Smithery) over standard
 * input/output to the Smarter.Poker MCP server at https://smarter.poker/api/mcp.
 * The tool list is a copy of the server's (`bin/tools-schema.json`, written by
 * `npm run sync`). Tool calls are forwarded; nothing is computed locally.
 */

import {
  SERVER_INFO,
  TOOLS,
  PROMPTS,
  RESOURCE_TEMPLATES,
  TOOL_NAME_ALIASES,
  STREAMER_COMMANDS,
  computeLocalFallback,
  executeTool,
  getPrompt,
  forwardRpc,
  startStdioServer,
} from '../src/index.mjs';

export {
  SERVER_INFO,
  TOOLS,
  PROMPTS,
  RESOURCE_TEMPLATES,
  TOOL_NAME_ALIASES,
  STREAMER_COMMANDS,
  computeLocalFallback,
  executeTool,
  getPrompt,
  forwardRpc,
  startStdioServer,
};

startStdioServer();
