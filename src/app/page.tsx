export default function Home() {
  return (
    <main style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "2rem", textAlign: "center", background: "#fafafa" }}>
      <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Preview Host</h1>
      <p style={{ color: "#666", maxWidth: 480 }}>This preview deployment is live and authenticated. Push your app code to a branch and Vercel will deploy it here automatically.</p>
      <p style={{ marginTop: "2rem", fontSize: "0.875rem", color: "#999" }}>MCP endpoint available at <code>/api/mcp</code></p>
    </main>
  );
}
