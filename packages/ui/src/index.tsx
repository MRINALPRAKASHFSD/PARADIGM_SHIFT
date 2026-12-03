import type { ButtonHTMLAttributes, ReactNode } from "react";

export type StatusTone = "healthy" | "degraded" | "neutral";

const TONE_STYLES: Record<StatusTone, { bg: string; fg: string; border: string }> = {
  healthy: { bg: "#ecfdf5", fg: "#065f46", border: "#a7f3d0" },
  degraded: { bg: "#fef2f2", fg: "#991b1b", border: "#fecaca" },
  neutral: { bg: "#f3f4f6", fg: "#374151", border: "#d1d5db" },
};

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: StatusTone;
}) {
  const palette = TONE_STYLES[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "2px 10px",
        borderRadius: "9999px",
        fontSize: "12px",
        fontWeight: 600,
        letterSpacing: "0.02em",
        backgroundColor: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.border}`,
      }}
    >
      {label}
    </span>
  );
}

export function SurfaceCard({
  title,
  subtitle,
  headerRight,
  children,
}: {
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        padding: "20px",
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600, color: "#111827" }}>
            {title}
          </h2>
          {subtitle ? (
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {headerRight ?? null}
      </div>
      {children}
    </section>
  );
}

export function KeyValueRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "8px 0",
        borderTop: "1px solid #f3f4f6",
        fontSize: "14px",
      }}
    >
      <span style={{ color: "#6b7280", fontWeight: 500 }}>{label}</span>
      <span style={{ color: "#111827", fontFamily: "ui-monospace, monospace" }}>{value}</span>
    </div>
  );
}

export function ActionButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      style={{
        padding: "8px 14px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        backgroundColor: props.disabled ? "#f3f4f6" : "#111827",
        color: props.disabled ? "#9ca3af" : "#ffffff",
        fontSize: "13px",
        fontWeight: 600,
        cursor: props.disabled ? "not-allowed" : "pointer",
        ...props.style,
      }}
    >
      {children}
    </button>
  );
}
