#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { listPreviews, getPreview, deletePreview } from "../lib/previews.js";

const server = new McpServer({ name: "preview-host", version: "0.2.0" });

function withPassword(url: string): string {
  const password = process.env.PREVIEW_PASSWORD ?? "";
  if (!password) return url;
  return `${url}?password=${encodeURIComponent(password)}`;
}

server.tool(
  "list_previews",
  "List all active previews hosted on preview-host. Returns IDs, names, creation times, and password-protected URLs.",
  {},
  async () => {
    const previews = await listPreviews();
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          count: previews.length,
          previews: previews.map((p) => ({
            id: p.id,
            name: p.name,
            createdAt: p.createdAt,
            url: withPassword(p.url),
            fileCount: Object.keys(p.files).length,
          })),
        }, null, 2),
      }],
    };
  }
);

server.tool(
  "get_preview",
  "Get details and the password-protected URL for a specific preview by ID.",
  { id: z.string().describe("Preview ID returned when the preview was uploaded.") },
  async ({ id }) => {
    const preview = await getPreview(id);
    if (!preview) return { content: [{ type: "text" as const, text: `Preview "${id}" not found` }] };
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          id: preview.id,
          name: preview.name,
          createdAt: preview.createdAt,
          url: withPassword(preview.url),
          fileCount: Object.keys(preview.files).length,
        }, null, 2),
      }],
    };
  }
);

server.tool(
  "delete_preview",
  "Delete a preview by ID, freeing up a slot. Use this when the preview is no longer needed.",
  {
    id: z.string().describe("Preview ID to delete."),
    deploy_token: z.string().describe("Deploy authorization token."),
  },
  async ({ id, deploy_token }) => {
    const expectedToken = process.env.DEPLOY_TOKEN;
    if (!expectedToken || deploy_token !== expectedToken) {
      return { content: [{ type: "text" as const, text: "Error: invalid deploy_token" }] };
    }
    const result = await deletePreview(id);
    return {
      content: [{
        type: "text" as const,
        text: result.deleted
          ? `Preview "${id}" deleted successfully`
          : `Error: ${result.error}`,
      }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("preview-host MCP server running on stdio");
}
main().catch((err) => { console.error("Fatal error:", err); process.exit(1); });
