import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlatformStatusPage } from "../src/pages/PlatformStatusPage";

describe("PlatformStatusPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders live API and PostgreSQL readiness when endpoints succeed", async () => {
    const now = new Date().toISOString();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/health/live")) {
        return new Response(
          JSON.stringify({
            status: "ok",
            service: "paradigm-shift-api",
            timestamp: now,
            uptimeSeconds: 10.5,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/health/ready")) {
        return new Response(
          JSON.stringify({
            status: "ready",
            service: "paradigm-shift-api",
            timestamp: now,
            checks: { database: { status: "up", latencyMs: 1.8 } },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          service: "paradigm-shift-api",
          environment: "development",
          version: "0.1.0",
          apiPrefix: "/api/v1",
          databaseProvider: "postgresql",
          timestamp: now,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    render(
      <PlatformStatusPage apiBaseUrl="http://127.0.0.1:4000" appName="PARADIGM SHIFT" />,
    );

    expect(screen.getByText(/Connecting to Platform API/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("READY")).toBeInTheDocument();
    });

    expect(screen.getByText("paradigm-shift-api")).toBeInTheDocument();
    expect(screen.getByText("postgresql")).toBeInTheDocument();
    expect(screen.getByText("1.8 ms")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("renders an error alert when the API is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Connection refused"));

    render(
      <PlatformStatusPage apiBaseUrl="http://127.0.0.1:4000" appName="PARADIGM SHIFT" />,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Connection refused/i);
    });

    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
