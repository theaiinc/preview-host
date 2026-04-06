export interface VercelDeployment {
  uid: string; name: string; url: string; state: string;
  meta?: { githubCommitRef?: string; githubCommitRepo?: string; githubCommitMessage?: string; };
  createdAt: number; ready?: number;
}

export interface DeploymentInfo {
  id: string; branch: string; url: string; secureUrl: string;
  state: string; createdAt: string; commitMessage?: string;
}

function getHeaders(): Record<string, string> {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw new Error("VERCEL_TOKEN is not set");
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

function teamQuery(): string {
  const teamId = process.env.VERCEL_TEAM_ID;
  return teamId ? `&teamId=${teamId}` : "";
}

const API = "https://api.vercel.com";

export async function listDeployments(branch?: string): Promise<DeploymentInfo[]> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) throw new Error("VERCEL_PROJECT_ID is not set");
  const password = process.env.PREVIEW_PASSWORD ?? "";
  const url = `${API}/v6/deployments?projectId=${projectId}&limit=50${teamQuery()}`;
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Vercel API error: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { deployments: VercelDeployment[] };
  let deployments = data.deployments;
  if (branch) deployments = deployments.filter((d) => d.meta?.githubCommitRef === branch);
  return deployments.map((d) => ({
    id: d.uid, branch: d.meta?.githubCommitRef ?? "unknown",
    url: `https://${d.url}`,
    secureUrl: `https://${d.url}?password=${encodeURIComponent(password)}`,
    state: d.state, createdAt: new Date(d.createdAt).toISOString(),
    commitMessage: d.meta?.githubCommitMessage,
  }));
}

export async function getDeploymentForBranch(branch: string): Promise<DeploymentInfo | null> {
  const deployments = await listDeployments(branch);
  return deployments.length > 0 ? deployments[0] : null;
}

export async function triggerRedeploy(deploymentId: string): Promise<{ id: string; url: string }> {
  const res = await fetch(`${API}/v13/deployments/${deploymentId}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Failed to fetch deployment: ${res.status}`);
  const deployment = (await res.json()) as VercelDeployment;
  const redeployRes = await fetch(`${API}/v13/deployments?forceNew=1${teamQuery()}`, {
    method: "POST", headers: getHeaders(),
    body: JSON.stringify({ name: deployment.name, deploymentId: deployment.uid, target: "preview" }),
  });
  if (!redeployRes.ok) throw new Error(`Vercel redeploy error: ${redeployRes.status} ${await redeployRes.text()}`);
  return (await redeployRes.json()) as { id: string; url: string };
}
