# Public Endpoints

Everything here is public and needs no account or key.

## MCP (remote)
- MCP endpoint: `https://mcp.rootfetch.com/mcp` (streamable HTTP, `POST` only; `GET` answers `405`)
- MCP setup page: `https://rootfetch.com/mcp.html`
- MCP Registry entry: `https://registry.modelcontextprotocol.io/v0/servers?search=io.github.khalidsaidi/rootfetch`

See [mcp_server.md](mcp_server.md) for the tools and the local package.

## Data files
- Profiles, one per TLD: `https://rootfetch.com/data/tlds.json`
- Latest count, change and flags per TLD: `https://rootfetch.com/data/latest.json`
- Every check for every TLD: `https://rootfetch.com/data/history.csv`
- Unusual jumps: `https://rootfetch.com/data/spikes.json`
- History of one TLD: `https://rootfetch.com/data/tld/<tld>.csv` (for example `https://rootfetch.com/data/tld/xyz.csv`)

## Machine entrypoints
- LLM index: `https://rootfetch.com/llms.txt`
- Sitemap: `https://rootfetch.com/sitemap.xml`
- Robots: `https://rootfetch.com/robots.txt`

## Human pages
- Trends: `https://rootfetch.com/`
- All TLDs: `https://rootfetch.com/tlds.html`
- One TLD: `https://rootfetch.com/tld/<tld>.html` (for example `https://rootfetch.com/tld/xyz.html`)
- Unusual jumps: `https://rootfetch.com/spikes.html`
- Data and method: `https://rootfetch.com/data.html`
- About: `https://rootfetch.com/about.html`
- Support: `https://rootfetch.com/support.html`
- Privacy: `https://rootfetch.com/privacy.html`
- Terms: `https://rootfetch.com/terms.html`

## Retired
These no longer exist and answer `404`: the MCP health, readiness, stats and events URLs under `rootfetch.com/mcp/` and `rootfetch.com/api/mcp/`, the admin dashboards, the AIR, OpenAPI, AI plugin, agent card and Glama files, the artifact files under `rootfetch.com/rootfetch/`, and the ops scoreboard API.

Old page addresses such as `/methodology`, `/runs`, `/compare`, `/security`, `/ops`, `/docs/mcp`, `/docs/integrations` and `/mcp/live` now only forward to one of the pages above.
