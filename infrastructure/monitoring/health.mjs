export async function checkHealth(baseUrl, fetchImpl = fetch) {
  const origin = new URL(baseUrl);
  if (origin.protocol !== "https:" || origin.pathname !== "/" || origin.search || origin.hash) {
    throw new Error("Health check requires an HTTPS origin");
  }

  const options = { signal: AbortSignal.timeout(5000), redirect: "error" };
  const frontend = await fetchImpl(origin, options);
  if (!frontend.ok) throw new Error(`Frontend returned HTTP ${frontend.status}`);
  await frontend.body?.cancel();

  const backend = await fetchImpl(new URL("/api/public/health", origin), {
    signal: AbortSignal.timeout(5000),
    redirect: "error",
  });
  if (!backend.ok) throw new Error(`Backend returned HTTP ${backend.status}`);
  const health = await backend.json();
  if (health.status !== "UP" || health.database !== "CONNECTED") {
    throw new Error("Backend or database is unhealthy");
  }
}

export async function handler() {
  await checkHealth(process.env.SITE_URL);
  console.log("Frontend, backend and database health checks passed");
}
