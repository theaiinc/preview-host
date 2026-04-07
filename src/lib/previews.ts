import { list, put, del, head } from "@vercel/blob";

export const MAX_PREVIEWS = 5;
const REGISTRY_PATH = "registry.json";

export interface Preview {
  id: string;
  name: string;
  createdAt: string;
  url: string;
  files: Record<string, string>; // relative path → blob URL
}

async function readRegistry(): Promise<Preview[]> {
  let blobMeta;
  try {
    blobMeta = await head(REGISTRY_PATH);
  } catch {
    return [];
  }
  const bustUrl = `${blobMeta.url}${blobMeta.url.includes("?") ? "&" : "?"}t=${Date.now()}`;
  const res = await fetch(bustUrl, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
}

async function writeRegistry(previews: Preview[]): Promise<void> {
  await put(REGISTRY_PATH, JSON.stringify(previews), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

export async function listPreviews(): Promise<Preview[]> {
  return readRegistry();
}

export async function getPreview(id: string): Promise<Preview | null> {
  const previews = await readRegistry();
  return previews.find((p) => p.id === id) ?? null;
}

export async function addPreview(preview: Preview): Promise<void> {
  const previews = await readRegistry();
  if (previews.length >= MAX_PREVIEWS) {
    throw new Error(`Max ${MAX_PREVIEWS} previews reached. Delete one first.`);
  }
  await writeRegistry([...previews, preview]);
}

export async function deletePreview(id: string): Promise<{ deleted: boolean; error?: string }> {
  const previews = await readRegistry();
  const preview = previews.find((p) => p.id === id);
  if (!preview) return { deleted: false, error: `Preview "${id}" not found` };
  const urls = Object.values(preview.files);
  if (urls.length > 0) await del(urls);
  await writeRegistry(previews.filter((p) => p.id !== id));
  return { deleted: true };
}
