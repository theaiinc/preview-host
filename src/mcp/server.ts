#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { listDeployments, getDeploymentForBranch, triggerRedeploy } from "../lib/vercel.js";

const server = new McpServer({ name: "preview-host", version: "0.1.0" });

server.tool("list_previews", "List all active Vercel preview deployments. Optionally filter by branch. Returns password-protected URLs for direct access.", { branch: z.string().optional().describe("Git branch name to filter by") }, async ({ branch }) => {
  const deployments = await listDeployments(branch);
  return { content: [{ type: "text" as const, text: JSON.stringify({ count: deployments.length, deployments: deployments.map((d) => ({ branch: d.branch, url: d.secureUrl, state: d.state, createdAt: d.createdAt, commitMessage: d.commitMessage })) }, null, 2) }] };
});

server.tool("get_preview_url", "Get the password-protected preview URL for a branch's latest deployment.", { branch: z.string().describe("Git branch name to look up") }, async ({ branch }) => {
  const deployment = await getDeploymentForBranch(branch);
  if (!deployment) return { content: [{ type: "text" as const, text: `No deployment found for branch "${branch}"` }] };
  return { content: [{ type: "text" as const, text: JSON.stringify({ branch: deployment.branch, url: deployment.secureUrl, state: deployment.state, createdAt: deployment.createdAt }, null, 2) }] };
});

server.tool("redeploy", "Trigger a redeploy of the latest deployment on a branch. Returns the new preview URL.", { branch: z.string().describe("Git branch to redeploy") }, async ({ branch }) => {
  const deployment = await getDeploymentForBranch(branch);
  if (!deployment) return { content: [{ type: "text" as const, text: `No deployment found for branch "${branch}" to redeploy` }] };
  const result = await triggerRedeploy(deployment.id);
  const password = process.env.PREVIEW_PASSWORD ?? "";
  return { content: [{ type: "text" as const, text: JSON.stringify({ message: `Redeploy triggered for branch "${branch}"`, deploymentId: result.id, url: `https://${result.url}?password=${encodeURIComponent(password)}` }, null, 2) }] };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("preview-host MCP server running on stdio");
}
main().catch((err) => { console.error("Fatal error:", err); process.exit(1); });
