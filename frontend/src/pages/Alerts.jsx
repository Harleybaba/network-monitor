import { AlertTriangle, Info, AlertCircle, CheckCircle } from "lucide-react";
import { useState } from "react";

const ICON = {
  info: <Info size={16} />,
  warning: <AlertTriangle size={16} />,
  critical: <AlertCircle size={16} />,
};

const SEV_FILTERS = ["all", "critical", "warning", "info"];

function formatTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

export function Alerts({ alerts, acknowledgeAlert, acknowledgeAll }) {
  const [filter, setFilter] = useState("all");
  const [showAcked, setShowAcked] = useState(false);

  const visible = alerts.filter((a) => {
    if (!showAcked && a.acknowledged) return false;
    if (filter !== "all" && a.severity !== filter) return false;
    return true;
  });

  const unacked = alerts.filter((a) => !a.acknowledged).length;

  return (
    <>
      {/* Toolbar */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {SEV_FILTERS.map((s) => (
            <button
              key={s}
              className={`btn ${filter === s ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setFilter(s)}
              style={{ textTransform: "capitalize" }}
            >
              {s}
            </button>
          ))}
        </div>

        <label style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          color: "var(--text-secondary)",
          fontSize: 12.5,
          cursor: "pointer",
        }}>
          <input
            type="checkbox"
            checked={showAcked}
            onChange={(e) => setShowAcked(e.target.checked)}
          />
          Show acknowledged
        </label>

        {unacked > 0 && (
          <button className="btn btn-ghost" style={{ marginLeft: "auto" }} onClick={acknowledgeAll}>
            <CheckCircle size={14} />
            Acknowledge all ({unacked})
          </button>
        )}
      </div>

      {/* Alert list */}
      {visible.length === 0 ? (
        <div className="empty-state">
          <CheckCircle size={32} style={{ color: "var(--online)" }} />
          <p>No alerts to display.</p>
          <p style={{ fontSize: 12 }}>
            {!showAcked && alerts.length > 0
              ? "All alerts acknowledged — toggle above to view history."
              : "The network looks clean."}
          </p>
        </div>
      ) : (
        <div className="alert-list">
          {visible.map((a) => (
            <div key={a.id} className={`alert-item ${a.severity}`} style={{ opacity: a.acknowledged ? 0.55 : 1 }}>
              <span className={`alert-icon ${a.severity}`}>{ICON[a.severity]}</span>
              <div className="alert-body">
                <div className="alert-message">{a.message}</div>
                <div className="alert-meta">
                  {a.device_ip} · {formatTime(a.timestamp)}
                  {a.acknowledged && " · acknowledged"}
                </div>
              </div>
              {!a.acknowledged && (
                <button className="alert-ack-btn" onClick={() => acknowledgeAlert(a.id)}>
                  Ack
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
