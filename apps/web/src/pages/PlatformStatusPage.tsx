import { useCallback, useEffect, useState } from "react";
import { ActionButton, KeyValueRow, StatusBadge, SurfaceCard } from "@paradigm-shift/ui";
import { fetchPlatformSnapshot, type PlatformSnapshot } from "../api/platformClient";

interface PlatformStatusPageProps {
  apiBaseUrl: string;
  appName: string;
}

export function PlatformStatusPage({ apiBaseUrl, appName }: PlatformStatusPageProps) {
  const [snapshot, setSnapshot] = useState<PlatformSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchPlatformSnapshot(apiBaseUrl);
      setSnapshot(next);
    } catch (err: unknown) {
      setSnapshot(null);
      setError(err instanceof Error ? err.message : "Unable to reach platform API");
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    let active = true;
    fetchPlatformSnapshot(apiBaseUrl)
      .then((next) => {
        if (active) {
          setSnapshot(next);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setSnapshot(null);
          setError(err instanceof Error ? err.message : "Unable to reach platform API");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [apiBaseUrl]);

  const isReady = snapshot?.readiness.status === "ready";
  const dbStatus = snapshot?.readiness.checks.database.status;

  return (
    <main
      style={{
        maxWidth: "880px",
        margin: "40px auto",
        padding: "0 20px",
        color: "#111827",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700 }}>{appName}</h1>
          <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4b5563" }}>
            Phase 2 Foundation — Live API &amp; PostgreSQL Diagnostics
          </p>
        </div>
        <ActionButton onClick={() => void loadSnapshot()} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh Status"}
        </ActionButton>
      </header>

      {error ? (
        <div
          role="alert"
          style={{
            marginBottom: "20px",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #fecaca",
            backgroundColor: "#fef2f2",
            color: "#991b1b",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div>
            <strong>API Unavailable:</strong> {error}
          </div>
          <ActionButton onClick={() => void loadSnapshot()} disabled={loading}>
            Retry
          </ActionButton>
        </div>
      ) : null}

      {loading && !snapshot && !error ? (
        <SurfaceCard title="Connecting to Platform API" subtitle={`Target: ${apiBaseUrl}`}>
          <p style={{ margin: 0, fontSize: "14px", color: "#4b5563" }}>
            Checking liveness, PostgreSQL readiness, and runtime metadata...
          </p>
        </SurfaceCard>
      ) : null}

      {snapshot ? (
        <div style={{ display: "grid", gap: "16px" }}>
          <SurfaceCard
            title="Runtime & Dependency Readiness"
            subtitle={`Verified at ${snapshot.fetchedAt}`}
            headerRight={
              <StatusBadge
                label={isReady ? "READY" : "NOT READY"}
                tone={isReady ? "healthy" : "degraded"}
              />
            }
          >
            <KeyValueRow label="API Liveness" value={snapshot.liveness.status} />
            <KeyValueRow
              label="API Uptime (s)"
              value={String(snapshot.liveness.uptimeSeconds)}
            />
            <KeyValueRow
              label="PostgreSQL Status"
              value={
                <StatusBadge
                  label={dbStatus === "up" ? "UP" : "DOWN"}
                  tone={dbStatus === "up" ? "healthy" : "degraded"}
                />
              }
            />
            <KeyValueRow
              label="PostgreSQL Latency (ms)"
              value={
                snapshot.readiness.checks.database.latencyMs !== undefined
                  ? `${snapshot.readiness.checks.database.latencyMs} ms`
                  : "N/A"
              }
            />
          </SurfaceCard>

          <SurfaceCard title="System Metadata" subtitle="Non-sensitive API configuration">
            <KeyValueRow label="Service" value={snapshot.systemInfo.service} />
            <KeyValueRow label="Environment" value={snapshot.systemInfo.environment} />
            <KeyValueRow label="Version" value={snapshot.systemInfo.version} />
            <KeyValueRow label="API Prefix" value={snapshot.systemInfo.apiPrefix} />
            <KeyValueRow
              label="Database Provider"
              value={snapshot.systemInfo.databaseProvider}
            />
          </SurfaceCard>
        </div>
      ) : null}
    </main>
  );
}
