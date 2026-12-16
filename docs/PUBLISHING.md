# Publishing Checklist

The MCP server in `packages/rootfetch-mcp-local` is published to npm and to the official MCP Registry by one workflow: `.github/workflows/publish-npm.yml`.

## Before Publishing

Bump the version in all three places. They must match:

- `packages/rootfetch-mcp-local/package.json`: `version`
- `packages/rootfetch-mcp-local/server.json`: top-level `version` and `packages[0].version`
- `packages/rootfetch-mcp-local/src/tools.ts`: `SERVER_VERSION`

Also check in `packages/rootfetch-mcp-local`:

- `mcpName` in `package.json` equals `name` in `server.json` (`io.github.khalidsaidi/rootfetch`)
- `remotes` in `server.json` holds the hosted endpoint (`https://mcp.rootfetch.com/mcp`)

Local sanity check:

```bash
cd packages/rootfetch-mcp-local
npm install
npm run build
npm pack --dry-run
```

The package ships `dist/`, `README.md` and `server.json`.

## Publish

The workflow runs on a pushed tag matching `v*`, or by manual dispatch (`workflow_dispatch`). It uses Node.js 24 and the latest npm, and needs no stored tokens: the job has `id-token: write`.

Steps, in order:

1. `npm install` and `npm run build` in `packages/rootfetch-mcp-local`.
2. npm, with trusted publishing (OIDC): `npm publish --access public` from `packages/rootfetch-mcp-local`. Skipped when that version is already on npm.
3. MCP Registry: download `mcp-publisher` from the latest `modelcontextprotocol/registry` release, run `mcp-publisher login github-oidc`, wait until the version is visible on npm, then run `mcp-publisher publish` from `packages/rootfetch-mcp-local` (it reads `server.json` there).

The workflow does not deploy the hosted endpoint or the website.

## Post-publish Verification

- npm has the new version: `npm view @khalidsaidi/rootfetch-mcp version`
- the package starts: `npx -y @khalidsaidi/rootfetch-mcp`
- the registry lists it: `https://registry.modelcontextprotocol.io/v0/servers?search=io.github.khalidsaidi/rootfetch`
- the hosted endpoint answers a JSON-RPC `initialize` and reports the new version in `serverInfo`:

```bash
curl -s -X POST https://mcp.rootfetch.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"check","version":"0"}}}'
```
