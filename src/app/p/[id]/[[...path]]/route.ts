import { NextRequest, NextResponse } from "next/server";
import { getPreview } from "@/lib/previews";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; path?: string[] }> }
) {
  const { id, path: pathSegments } = await params;
  const preview = await getPreview(id);
  if (!preview) {
    return new NextResponse("Preview not found", { status: 404 });
  }

  // Resolve the file path: default to index.html
  const filePath = pathSegments && pathSegments.length > 0
    ? pathSegments.join("/")
    : "index.html";
  const servingIndex = filePath === "index.html";

  let blobUrl = preview.files[filePath];

  // Fallback: try index.html inside a directory
  if (!blobUrl && !filePath.includes(".")) {
    blobUrl = preview.files[`${filePath}/index.html`] ?? preview.files["index.html"];
  }

  if (!blobUrl) {
    return new NextResponse("File not found", { status: 404 });
  }

  const res = await fetch(blobUrl, { cache: "no-store" });
  if (!res.ok) {
    return new NextResponse("File unavailable", { status: 502 });
  }

  const contentType = res.headers.get("content-type") ?? "application/octet-stream";

  // Inject <base> tag into index.html so relative paths resolve correctly
  if (servingIndex && contentType.includes("html")) {
    let html = await res.text();
    const baseTag = `<base href="/p/${id}/">`;
    if (!html.includes("<base")) {
      html = html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`);
    }
    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const body = await res.arrayBuffer();
  return new NextResponse(body, {
    status: 200,
    headers: { "Content-Type": contentType },
  });
}
