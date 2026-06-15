import { LatencyChart } from "../components/LatencyChart";
import { BandwidthChart } from "../components/BandwidthChart";
import { StatusBadge } from "../components/StatusBadge";
import { PingSparkline } from "../components/PingSparkline";
import { formatMs, formatMbps, timeAgo } from "../utils/time";

function StatCard({ label, value, sub, color }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value${color ? ` ${color}` : ""}`}>{value ?? "—"}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function Dashboard({ summary, devices, bandwidthHistory, onNavigate }) {
  const bw = bandwidthHistory[bandwidthHistory.length - 1];
  const topDevices = [...devices]
    .sort((a, b) => (b.latency_ms ?? 0) - (a.latency_ms ?? 0))
    .slice(0, 8);

  return (
    <>
      {/* Stat row */}
      <div className="stat-grid">
        <StatCard
          label="Total Devices"
          value={summary?.total_devices ?? 0}
          sub="on network"
          color="sky"
        />
        <StatCard
          label="Online"
          value={summary?.online_devices ?? 0}
          sub={`of ${summary?.total_devices ?? 0} devices`}
          color="online"
        />
        <StatCard
          label="Avg Latency"
          value={summary?.avg_latency_ms != null ? `${summary.avg_latency_ms.toFixed(1)}` : "—"}
          sub="milliseconds"
        />
        <StatCard
          label="Download"
          value={bw ? bw.mbps_recv.toFixed(2) : "—"}
          sub="Mbps current"
          color="sky"
        />
        <StatCard
          label="Upload"
          value={bw ? bw.mbps_sent.toFixed(2) : "—"}
          sub="Mbps current"
        />
        <StatCard
          label="Active Alerts"
          value={summary?.active_alerts ?? 0}
          sub="unacknowledged"
          color={summary?.active_alerts > 0 ? "danger" : undefined}
        />
      </div>

      {/* Charts row */}
      <div className="chart-grid">
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Average Latency</span>
            <span className="panel-tag">LIVE</span>
          </div>
          <div className="panel-body">
            <LatencyChart devices={devices} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Bandwidth</span>
            <span className="panel-tag">LIVE</span>
          </div>
          <div className="panel-body">
            <BandwidthChart history={bandwidthHistory} />
          </div>
        </div>
      </div>

      {/* Device table */}
      <div className="device-table-wrap">
        <div className="panel-header" style={{ padding: "14px 18px" }}>
          <span className="panel-title">Device Overview</span>
          <button className="btn btn-ghost" onClick={() => onNavigate("devices")}>
            View all →
          </button>
        </div>
        <table className="device-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>IP Address</th>
              <th>Hostname</th>
              <th>Latency</th>
              <th>Loss</th>
              <th>Uptime</th>
              <th>Last Seen</th>
              <th>Ping History</th>
            </tr>
          </thead>
          <tbody>
            {topDevices.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <div className="empty-state">
                    <p>Scanning network…</p>
                  </div>
                </td>
              </tr>
            ) : (
              topDevices.map((d) => (
                <tr key={d.id}>
                  <td><StatusBadge status={d.status} /></td>
                  <td className="mono">{d.ip}</td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {d.hostname ?? <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                  <td className="mono">{formatMs(d.latency_ms)}</td>
                  <td className="mono" style={{
                    color: d.packet_loss > 10 ? "var(--danger)" :
                           d.packet_loss > 0  ? "var(--warning)" : "inherit"
                  }}>
                    {d.packet_loss.toFixed(1)}%
                  </td>
                  <td className="mono" style={{
                    color: d.uptime_pct < 90 ? "var(--warning)" : "var(--online)"
                  }}>
                    {d.uptime_pct.toFixed(1)}%
                  </td>
                  <td style={{ color: "var(--text-secondary)", fontSize: 12 }}>
                    {timeAgo(d.last_seen)}
                  </td>
                  <td><PingSparkline history={d.ping_history} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
