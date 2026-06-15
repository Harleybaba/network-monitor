import { Activity } from "lucide-react";

const NAV_ITEMS = [
  { path: "dashboard", label: "Dashboard", icon: "▦" },
  { path: "devices",   label: "Devices",   icon: "⬡" },
  { path: "alerts",    label: "Alerts",    icon: "⚑" },
];

export function Sidebar({ currentPage, onNavigate, connected, unreadAlerts }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Activity size={16} strokeWidth={2.5} />
        </div>
        <div className="sidebar-logo-text">
          Net<span>Watch</span>
        </div>
      </div>

      <div className="sidebar-section-label">Monitor</div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.path}
            className={`sidebar-link${currentPage === item.path ? " active" : ""}`}
            onClick={() => onNavigate(item.path)}
          >
            <span style={{ fontSize: 15 }}>{item.icon}</span>
            {item.label}
            {item.path === "alerts" && unreadAlerts > 0 && (
              <span className="badge">{unreadAlerts}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-footer-text">
          <span className={`connection-dot${connected ? "" : " offline"}`} />
          {connected ? "Live — WebSocket" : "Reconnecting…"}
        </div>
      </div>
    </aside>
  );
}
