# RootFetch MCP Server

RootFetch has two MCP servers. Both are read-only, and neither performs CZDS auth or zone downloads.

1. The public server (TypeScript, `packages/rootfetch-mcp-local`): hosted at `https://mcp.rootfetch.com/mcp` and published to npm as a local stdio package. This is the one listed in the MCP Registry.
2. A Python server (`rootfetch mcp serve`) for local work on a checkout of this repository. It is not hosted anywhere.

## Hosted MCP

- URL: `https://mcp.rootfetch.com/mcp`
- Transport: streamable HTTP, stateless (no sessions), JSON responses
- Auth: none. No account, key or token.
- Server info: name `rootfetch`, version `0.2.1`
- Setup steps for each client: https://rootfetch.com/mcp.html

Protocol notes:

- `POST /mcp` accepts JSON-RPC (`initialize`, `tools/list`, `tools/call`).
- Clients should send `Content-Type: application/json` and `Accept: application/json, text/event-stream`.
- `GET /mcp` answers `405` with `Allow: POST, OPTIONS`; `OPTIONS /mcp` answers `204` with CORS headers.
- `https://mcp.rootfetch.com/` redirects to the setup page.
- There are no health, readiness, stats or admin endpoints.

The old `https://rootfetch.com/mcp` address is not an MCP endpoint: it serves the setup page and answers `405` to `POST`.

## Tools

The hosted server and the npm package expose the same five tools. All are read-only.

- `lookup_tld`: profile of one domain extension (TLD): registered domains, size rank, who runs it, when it launched, growth, unusual registration jumps and a data-based safety verdict. Accepts `.xyz`, `xyz` or `example.xyz`.
- `rank_tlds`: rank domain extensions by size or by growth at their latest check (`largest`, `fastest_growing`, `fastest_shrinking`, `biggest_gains`). Growth is per week.
- `recent_jumps`: extensions that gained at least 1,000 domains and 5% or more within 21 days, newest first.
- `compare_tlds`: side-by-side size, growth, operator and safety for 2 to 10 domain extensions.
- `tld_history`: every recorded domain count for one extension, oldest first.

Each tool returns a text summary and the same data as structured content.

Coverage: ~1,080 generic extensions counted from ICANN CZDS zone files. `.com` and country codes such as `.uk` are not covered.

## Where the Code Lives

Everything is in `packages/rootfetch-mcp-local`:

- `src/tools.ts`: the five tools, the server name and `SERVER_VERSION`
- `src/cli.ts`: stdio entry point for the npm package
- `api/mcp.ts`: the hosted HTTP handler (a Vercel function; `vercel.json` rewrites `/mcp` to it)
- `server.json`: MCP Registry metadata

The tools read RootFetch's public data files and nothing else:

- `https://rootfetch.com/data/tlds.json`
- `https://rootfetch.com/data/spikes.json`
- `https://rootfetch.com/data/tld/<tld>.csv`

Responses are cached in memory for 10 minutes. `ROOTFETCH_DATA_URL` overrides the base URL (default `https://rootfetch.com`).

## Local MCP Package

The same server over stdio:

- npm: `@khalidsaidi/rootfetch-mcp`
- command: `npx -y @khalidsaidi/rootfetch-mcp`
- Node.js: 20 or newer
- registry name: `io.github.khalidsaidi/rootfetch`
- registry metadata: `packages/rootfetch-mcp-local/server.json`

Client configuration:

```json
{
  "mcpServers": {
    "rootfetch": { "command": "npx", "args": ["-y", "@khalidsaidi/rootfetch-mcp"] }
  }
}
```

## Python MCP Server (local only)

`rootfetch mcp serve` (code in `rootfetch/mcp_server/`) serves files from a local checkout: signals, counts, digests and docs. Its tools and resources are different from the public server's and it is not deployed.

Resources:

- `rootfetch://signals/latest`
- `rootfetch://signals/top_movers/{date}`, `rootfetch://signals/anomalies/{date}`, `rootfetch://signals/sector_snapshot/{date}`
- `rootfetch://growth_trends`
- `rootfetch://daily_counts/{date}`
- `rootfetch://approved_tlds/{date}`
- `rootfetch://digest/{date}` and `rootfetch://digest/latest`
- `rootfetch://docs/{doc_name}`

Tools:

- `rootfetch_health`, `rootfetch_get_latest`, `rootfetch_get_tld_timeseries`
- `rootfetch_top_movers`, `rootfetch_anomalies`
- `rag_search`, `rag_get_chunk`

Prompts:

- `rootfetch_daily_brief`, `rootfetch_investigate_tld`

STDIO (the default transport):

```bash
rootfetch mcp serve --transport stdio
```

Streamable HTTP:

```bash
rootfetch mcp serve --transport streamable-http --port 8000
```

When using STDIO transport, logs must stay off stdout.
