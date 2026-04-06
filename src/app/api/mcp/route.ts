import { NextRequest, NextResponse } from "next/server";
import { toolDefinitions, handleToolCall } from "@/mcp/tools";

function authenticate(request: NextRequest): boolean {
  const apiKey = process.env.MCP_API_KEY;
  if (!apiKey) return true;
  const auth = request.headers.get("Authorization");
  if (!auth) return false;
  return auth.replace(/^Bearer\s+/i, "") === apiKey;
}

export async function GET(request: NextRequest) {
  if (!authenticate(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ name: "preview-host", version: "0.1.0", tools: toolDefinitions });
}

export async function POST(request: NextRequest) {
  if (!authenticate(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = (await request.json()) as { tool: string; args?: Record<string, unknown> };
    if (!body.tool) return NextResponse.json({ error: "Missing 'tool' in request body" }, { status: 400 });
    const result = await handleToolCall(body.tool, body.args ?? {});
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
