import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";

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
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.value?.toFixed(3)} Mbps
        </div>
      ))}
    </div>
  );
}

export function BandwidthChart({ history = [] }) {
  const data = history.slice(-60).map((s) => ({
    mbps_recv: s.mbps_recv,
    mbps_sent: s.mbps_sent,
  }));

  if (!data.length) {
    return (
      <div className="empty-state" style={{ padding: 32 }}>
        <p>Collecting bandwidth data…</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -10 }}>
        <defs>
          <linearGradient id="gradRecv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradSent" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#34D399" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis hide />
        <YAxis
          tick={{ fill: "var(--text-muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}
          axisLine={false}
          tickLine={false}
          unit=" M"
          width={40}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="mbps_recv"
          name="Download"
          stroke="#38BDF8"
          strokeWidth={2}
          fill="url(#gradRecv)"
          dot={false}
        />
        <Area
          type="monotone"
          dataKey="mbps_sent"
          name="Upload"
          stroke="#34D399"
          strokeWidth={2}
          fill="url(#gradSent)"
          dot={false}
        />
        <Legend
          wrapperStyle={{
            fontSize: 11,
            fontFamily: "var(--font-mono)",
            paddingTop: 8,
          }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
