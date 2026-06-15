import { useState } from "react";
import { StatusBadge } from "../components/StatusBadge";
import { PingSparkline } from "../components/PingSparkline";
import { formatMs, timeAgo } from "../utils/time";
import { api } from "../api/client";

const FILTERS = ["all", "online", "offline", "unstable"];

export function Devices({ devices }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [removingId, setRemovingId] = useState(null);

  const visible = devices.filter((d) => {
    if (filter !== "all" && d.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.ip.includes(q) ||
        d.hostname?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleRemove = async (id) => {
    if (!confirm("Remove this device from the registry?")) return;
    setRemovingId(id);
    try {
      await api.removeDevice(id);
    } catch {}
    setRemovingId(null);
  };

  return (
    <>
      {/* Toolbar */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input
          type="text"
          placeholder="Search IP or hostname…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            background: "var(--bg-input)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r-sm)",
            padding: "7px 12px",
            color: "var(--text-primary)",
            fontFamily: "var(--font-mono)",
            fontSize: 13,
            width: 220,
            outline: "none",
          }}
        />
        <div style={{ display: "flex", gap: 6 }}>
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`btn ${filter === f ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setFilter(f)}
              style={{ textTransform: "capitalize" }}
            >
              {f}
            </button>
          ))}
        </div>
        <span style={{ marginLeft: "auto", color: "var(--text-muted)", fontSize: 12, fontFamily: "var(--font-mono)" }}>
          {visible.length} device{visible.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      <div className="device-table-wrap">
        <table className="device-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>IP Address</th>
              <th>Hostname</th>
              <th>Latency</th>
              <th>Packet Loss</th>
              <th>Uptime</th>
              <th>First Seen</th>
              <th>Last Seen</th>
              <th>Ping History</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={10}>
                  <div className="empty-state">
                    <p>{devices.length === 0 ? "Scanning network…" : "No devices match this filter."}</p>
                  </div>
                </td>
              </tr>
            ) : (
              visible.map((d) => (
                <tr key={d.id} style={{ opacity: removingId === d.id ? 0.4 : 1 }}>
                  <td><StatusBadge status={d.status} /></td>
                  <td className="mono">{d.ip}</td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {d.hostname ?? <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                  <td className="mono" style={{
                    color: d.latency_ms > 300 ? "var(--danger)" :
                           d.latency_ms > 100 ? "var(--warning)" : "inherit"
                  }}>
                    {formatMs(d.latency_ms)}
                  </td>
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
                    {timeAgo(d.first_seen)}
                  </td>
                  <td style={{ color: "var(--text-secondary)", fontSize: 12 }}>
                    {timeAgo(d.last_seen)}
                  </td>
                  <td><PingSparkline history={d.ping_history} /></td>
                  <td>
                    <button
                      className="alert-ack-btn"
                      onClick={() => handleRemove(d.id)}
                      disabled={removingId === d.id}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
