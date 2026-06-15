export function PingSparkline({ history = [] }) {
  const recent = history.slice(-20);
  if (!recent.length) {
    return <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: 12 }}>—</span>;
  }

  const latencies = recent.filter((p) => p.success).map((p) => p.latency_ms);
  const max = Math.max(...latencies, 1);

  return (
    <div className="ping-spark">
      {recent.map((p, i) => {
        const h = p.success ? Math.max(4, (p.latency_ms / max) * 28) : 4;
        return (
          <div
            key={i}
            className={`ping-bar${p.success ? "" : " miss"}`}
            style={{ height: `${h}px` }}
            title={p.success ? `${p.latency_ms.toFixed(1)}ms` : "Timeout"}
          />
        );
      })}
    </div>
  );
}
