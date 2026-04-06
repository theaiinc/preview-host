# preview-host

A Next.js 15 app that provides password-protected Vercel preview deployments with an MCP (Model Context Protocol) server interface for AI agents.

## What It Does

- **Password protection**: All preview deployments are gated behind a shared password. Visit any URL with `?password=YOUR_PASSWORD` to authenticate — subsequent requests use a cookie (valid 4 hours).
- **MCP interface**: Exposes three tools (`list_previews`, `get_preview_url`, `redeploy`) via both stdio (for Claude Desktop) and HTTP (`/api/mcp`) for AI agents to interact with Vercel preview deployments programmatically.
- **Vercel integration**: Queries the Vercel API to list deployments, look up branches, and trigger redeployments.

## Setup

### 1. Clone and install

```bash
git clone https://github.com/theaiinc/preview-host.git
cd preview-host
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Description |
|---|---|
| `PREVIEW_PASSWORD` | Shared password for accessing preview deployments |
| `VERCEL_TOKEN` | Vercel API token (create at vercel.com/account/tokens) |
| `VERCEL_PROJECT_ID` | Your Vercel project ID (e.g. `prj_xxxxxxxxxxxx`) |
| `VERCEL_TEAM_ID` | Your Vercel team ID (optional, leave blank for personal accounts) |
| `MCP_API_KEY` | API key for the HTTP MCP endpoint (optional, leave blank to disable auth) |

### 3. Link to Vercel

```bash
npx vercel link
```

### 4. Deploy

Push to `main` or any branch — Vercel will automatically deploy previews.

## MCP Server

### Stdio (Claude Desktop)

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "preview-host": {
      "command": "npx",
      "args": ["tsx", "/path/to/preview-host/src/mcp/server.ts"],
      "env": {
        "PREVIEW_PASSWORD": "your-secret-password",
        "VERCEL_TOKEN": "your-vercel-token",
        "VERCEL_PROJECT_ID": "prj_xxxxxxxxxxxx",
        "VERCEL_TEAM_ID": ""
      }
    }
  }
}
```

Or run directly:

```bash
npm run mcp
```

### HTTP API (`/api/mcp`)

**List available tools:**

```bash
GET /api/mcp
Authorization: Bearer YOUR_MCP_API_KEY
```

**Call a tool:**

```bash
POST /api/mcp
Authorization: Bearer YOUR_MCP_API_KEY
Content-Type: application/json

{
  "tool": "list_previews",
  "args": { "branch": "main" }
}
```

## MCP Tools

### `list_previews`

List all active Vercel preview deployments. Returns password-protected URLs for direct access.

**Input:**
- `branch` _(optional)_: Filter by git branch name

**Output:** Array of deployments with `branch`, `url` (with password), `state`, `createdAt`, `commitMessage`

### `get_preview_url`

Get the password-protected preview URL for a branch's latest deployment.

**Input:**
- `branch` _(required)_: Git branch name to look up

**Output:** Deployment info with secure URL

### `redeploy`

Trigger a redeploy of the latest deployment on a branch.

**Input:**
- `branch` _(required)_: Git branch to redeploy

**Output:** New deployment ID and preview URL

## Deploying an App to a Preview Branch

1. Push a branch to GitHub — Vercel automatically creates a preview deployment
2. Use `get_preview_url` to retrieve the password-protected URL
3. Share the URL; recipients authenticate with `?password=YOUR_PASSWORD`
4. Use `redeploy` to trigger a fresh build if needed

## Dev Commands

```bash
npm run dev      # Start Next.js dev server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
npm run mcp      # Start MCP stdio server
```
