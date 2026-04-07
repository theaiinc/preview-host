import { NextRequest, NextResponse } from "next/server";
import { toolDefinitions, handleToolCall } from "@/mcp/tools";

function authenticate(request: NextRequest): boolean {
  const apiKey = process.env.MCP_API_KEY;
  if (!apiKey) return true;
  const auth = request.headers.get("Authorization");
  if (!auth) return false;
  return auth.replace(/^Bearer\s+/i, "") === apiKey;
}

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

function rpcResult(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result });
}

function rpcError(id: string | number | null | undefined, code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
}

export async function POST(request: NextRequest) {
  if (!authenticate(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: JsonRpcRequest;
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error");
  }

  const { id, method, params } = body;

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "preview-host", version: "0.1.0" },
      });

    case "notifications/initialized":
      return new NextResponse(null, { status: 204 });

    case "tools/list":
      return rpcResult(id, {
        tools: toolDefinitions.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
        })),
      });

    case "tools/call": {
      const toolName = params?.name as string;
      const toolArgs = (params?.arguments ?? {}) as Record<string, unknown>;
      if (!toolName) return rpcError(id, -32602, "Missing tool name");
      try {
        const result = await handleToolCall(toolName, toolArgs);
        return rpcResult(id, result);
      } catch (err) {
        return rpcError(id, -32603, err instanceof Error ? err.message : String(err));
      }
    }

    default:
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}
