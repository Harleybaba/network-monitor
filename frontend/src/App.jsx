import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import { Devices } from "./pages/Devices";
import { Alerts } from "./pages/Alerts";
import { useNetworkStore } from "./hooks/useNetworkStore";

const PAGE_TITLES = {
  dashboard: { title: "Dashboard",  sub: "Live network overview" },
  devices:   { title: "Devices",    sub: "All discovered hosts" },
  alerts:    { title: "Alerts",     sub: "Events and threshold breaches" },
};

export default function App() {
  const [page, setPage] = useState("dashboard");
  const {
    connected, summary, devices, alerts,
    bandwidthHistory, lastUpdated,
    acknowledgeAlert, acknowledgeAll,
  } = useNetworkStore();

  const unreadAlerts = alerts.filter((a) => !a.acknowledged).length;
  const { title, sub } = PAGE_TITLES[page];

  return (
    <div className="app-shell">
      <Sidebar
        currentPage={page}
        onNavigate={setPage}
        connected={connected}
        unreadAlerts={unreadAlerts}
      />

      <div className="main-area">
        {/* Topbar */}
        <header className="topbar">
          <div>
            <div className="topbar-title">{title}</div>
            <div className="topbar-sub">{sub}</div>
          </div>
          <div className="topbar-spacer" />
          {lastUpdated && (
            <div className="topbar-pill">
              Updated {lastUpdated.toLocaleTimeString()}
            </div>
          )}
          <div className="topbar-pill">
            <span style={{ color: connected ? "var(--online)" : "var(--danger)" }}>●</span>
            {connected ? "Live" : "Offline"}
          </div>
        </header>

        {/* Page */}
        <main className="page-content">
          {page === "dashboard" && (
            <Dashboard
              summary={summary}
              devices={devices}
              bandwidthHistory={bandwidthHistory}
              onNavigate={setPage}
            />
          )}
          {page === "devices" && <Devices devices={devices} />}
          {page === "alerts" && (
            <Alerts
              alerts={alerts}
              acknowledgeAlert={acknowledgeAlert}
              acknowledgeAll={acknowledgeAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}
