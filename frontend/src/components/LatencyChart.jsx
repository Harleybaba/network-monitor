import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import { format } from "../utils/time";

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--bg-surface)",
      border: "1px solid var(--border-md)",
      borderRadius: "var(--r-sm)",
      padding: "8px 12px",
      fontSize: 12,
      fontFamily: "var(--font-mono)",
    }}>
      <div style={{ color: "var(--sky)" }}>{payload[0]?.value?.toFixed(1)} ms</div>
      <div style={{ color: "var(--text-muted)" }}>{payload[0]?.payload?.label}</div>
    </div>
  );
}

export function LatencyChart({ devices }) {
  // Build a simple dataset: avg latency across online devices per tick
  // We use each device's most recent ping result
  const points = (() => {
    if (!devices.length) return [];
    const minLen = Math.min(
      ...devices.filter(d => d.ping_history?.length).map(d => d.ping_history.length)
    );
    const n = Math.min(minLen, 30);
    const result = [];
    for (let i = n - 1; i >= 0; i--) {
      const vals = devices
        .map(d => d.ping_history?.[d.ping_history.length - 1 - i])
        .filter(p => p?.success)
        .map(p => p.latency_ms);
      if (vals.length) {
        result.push({
          avg: parseFloat((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)),
          label: vals.length + " devices",
        });
      }
    }
    return result;
  })();

  if (!points.length) {
    return (
      <div className="empty-state" style={{ padding: 32 }}>
        <p>Collecting latency data…</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis hide />
        <YAxis
          tick={{ fill: "var(--text-muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}
          axisLine={false}
          tickLine={false}
          unit=" ms"
        />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="avg"
          stroke="var(--sky)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: "var(--sky)", strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
