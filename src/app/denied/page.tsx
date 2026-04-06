export default function DeniedPage() {
  return (
    <main style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "2rem", textAlign: "center", background: "#fff" }}>
      <h1 style={{ fontSize: "2rem", color: "#e53e3e", marginBottom: "0.5rem" }}>Access Denied</h1>
      <p style={{ color: "#666", maxWidth: 480 }}>This preview deployment is password-protected. Append <code>?password=YOUR_PASSWORD</code> to the URL to gain access.</p>
    </main>
  );
}
