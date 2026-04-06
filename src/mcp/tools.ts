import { listDeployments, getDeploymentForBranch, triggerRedeploy } from "@/lib/vercel";

export const toolDefinitions = [
  {
    name: "list_previews",
    description: "List all active Vercel preview deployments. Optionally filter by branch. Returns password-protected URLs.",
    inputSchema: {
      type: "object" as const,
      properties: { branch: { type: "string", description: "Git branch name to filter by. Omit to list all." } },
    },
  },
  {
    name: "get_preview_url",
    description: "Get the password-protected preview URL for a branch's latest deployment.",
    inputSchema: {
      type: "object" as const,
      properties: { branch: { type: "string", description: "Git branch name to look up." } },
      required: ["branch"],
    },
  },
  {
    name: "redeploy",
    description: "Trigger a redeploy of the latest deployment on a branch.",
    inputSchema: {
      type: "object" as const,
      properties: { branch: { type: "string", description: "Git branch to redeploy." } },
      required: ["branch"],
    },
  },
];

export async function handleToolCall(name: string, args: Record<string, unknown>): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  switch (name) {
    case "list_previews": {
      const branch = args.branch as string | undefined;
      const deployments = await listDeployments(branch);
      return { content: [{ type: "text", text: JSON.stringify({ count: deployments.length, deployments: deployments.map((d) => ({ branch: d.branch, url: d.secureUrl, state: d.state, createdAt: d.createdAt, commitMessage: d.commitMessage })) }, null, 2) }] };
    }
    case "get_preview_url": {
      const branch = args.branch as string;
      if (!branch) return { content: [{ type: "text", text: "Error: branch is required" }] };
      const deployment = await getDeploymentForBranch(branch);
      if (!deployment) return { content: [{ type: "text", text: `No deployment found for branch "${branch}"` }] };
      return { content: [{ type: "text", text: JSON.stringify({ branch: deployment.branch, url: deployment.secureUrl, state: deployment.state, createdAt: deployment.createdAt }, null, 2) }] };
    }
    case "redeploy": {
      const branch = args.branch as string;
      if (!branch) return { content: [{ type: "text", text: "Error: branch is required" }] };
      const deployment = await getDeploymentForBranch(branch);
      if (!deployment) return { content: [{ type: "text", text: `No deployment found for branch "${branch}" to redeploy` }] };
      const result = await triggerRedeploy(deployment.id);
      const password = process.env.PREVIEW_PASSWORD ?? "";
      return { content: [{ type: "text", text: JSON.stringify({ message: `Redeploy triggered for branch "${branch}"`, deploymentId: result.id, url: `https://${result.url}?password=${encodeURIComponent(password)}` }, null, 2) }] };
    }
    default:
      return { content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }
}
