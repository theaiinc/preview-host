import { listPreviews, getPreview, deletePreview } from "@/lib/previews";

export const toolDefinitions = [
  {
    name: "list_previews",
    description: "List all active previews hosted on preview-host. Returns IDs, names, creation times, and password-protected URLs.",
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "get_preview",
    description: "Get details and the password-protected URL for a specific preview by ID.",
    inputSchema: {
      type: "object" as const,
      properties: {
        id: { type: "string", description: "Preview ID returned when the preview was uploaded." },
      },
      required: ["id"],
    },
  },
  {
    name: "delete_preview",
    description: "Delete a preview by ID, freeing up a slot. Use this when the preview is no longer needed.",
    inputSchema: {
      type: "object" as const,
      properties: {
        id: { type: "string", description: "Preview ID to delete." },
        deploy_token: { type: "string", description: "Deploy authorization token." },
      },
      required: ["id", "deploy_token"],
    },
  },
];

function withPassword(url: string): string {
  const password = process.env.PREVIEW_PASSWORD ?? "";
  if (!password) return url;
  return `${url}?password=${encodeURIComponent(password)}`;
}

export async function handleToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  switch (name) {
    case "list_previews": {
      const previews = await listPreviews();
      return {
        content: [{
          type: "text",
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

    case "get_preview": {
      const id = args.id as string;
      if (!id) return { content: [{ type: "text", text: "Error: id is required" }] };
      const preview = await getPreview(id);
      if (!preview) return { content: [{ type: "text", text: `Preview "${id}" not found` }] };
      return {
        content: [{
          type: "text",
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

    case "delete_preview": {
      const id = args.id as string;
      const deployToken = args.deploy_token as string;
      const expectedToken = process.env.DEPLOY_TOKEN;
      if (!expectedToken || deployToken !== expectedToken) {
        return { content: [{ type: "text", text: "Error: invalid deploy_token" }] };
      }
      if (!id) return { content: [{ type: "text", text: "Error: id is required" }] };
      const result = await deletePreview(id);
      return {
        content: [{
          type: "text",
          text: result.deleted
            ? `Preview "${id}" deleted successfully`
            : `Error: ${result.error}`,
        }],
      };
    }

    default:
      return { content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }
}
