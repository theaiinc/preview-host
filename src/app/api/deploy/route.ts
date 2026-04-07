import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import AdmZip from "adm-zip";
import { addPreview, MAX_PREVIEWS, listPreviews } from "@/lib/previews";
import { lookup } from "mime-types";

function authenticate(request: NextRequest): boolean {
  const token = process.env.DEPLOY_TOKEN;
  if (!token) return false;
  const auth = request.headers.get("Authorization");
  if (!auth) return false;
  return auth.replace(/^Bearer\s+/i, "") === token;
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export async function POST(request: NextRequest) {
  if (!authenticate(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const previews = await listPreviews();
  if (previews.length >= MAX_PREVIEWS) {
    return NextResponse.json(
      { error: `Max ${MAX_PREVIEWS} previews reached. Delete one first.` },
      { status: 409 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "Missing 'file' field (zip)" }, { status: 400 });
  }

  const name = (formData.get("name") as string | null) ?? file.name ?? "preview";
  const id = generateId();

  const buffer = Buffer.from(await file.arrayBuffer());
  let zip: AdmZip;
  try {
    zip = new AdmZip(buffer);
  } catch {
    return NextResponse.json({ error: "Invalid zip file" }, { status: 400 });
  }

  const entries = zip.getEntries().filter((e) => !e.isDirectory);
  if (entries.length === 0) {
    return NextResponse.json({ error: "Zip file is empty" }, { status: 400 });
  }

  const files: Record<string, string> = {};
  await Promise.all(
    entries.map(async (entry) => {
      const relativePath = entry.entryName.replace(/^\/+/, "");
      const data = entry.getData();
      const contentType = lookup(relativePath) || "application/octet-stream";
      const blob = await put(`previews/${id}/${relativePath}`, data, {
        access: "public",
        contentType,
        addRandomSuffix: false,
      });
      files[relativePath] = blob.url;
    })
  );

  const password = process.env.PREVIEW_PASSWORD ?? "";
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://preview-host-ten.vercel.app";
  const previewUrl = `${baseUrl}/p/${id}`;

  await addPreview({
    id,
    name,
    createdAt: new Date().toISOString(),
    url: previewUrl,
    files,
  });

  return NextResponse.json({
    id,
    url: `${previewUrl}?password=${encodeURIComponent(password)}`,
    name,
    fileCount: entries.length,
  });
}
