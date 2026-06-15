import { useState, useCallback, useEffect, useRef } from "react";
import { useWebSocket } from "./useWebSocket";
import { api } from "../api/client";

export function useNetworkStore() {
  const [summary, setSummary] = useState(null);
  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [bandwidthHistory, setBandwidthHistory] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const touch = () => setLastUpdated(new Date());

  const handleMessage = useCallback((payload) => {
    const { event, data } = payload;

    switch (event) {
      case "init":
        setSummary(data.summary);
        setDevices(data.devices || []);
        setAlerts(data.alerts || []);
        setBandwidthHistory(data.bandwidth_history || []);
        touch();
        break;

      case "ping_update":
        setDevices(data.devices || []);
        touch();
        break;

      case "scan_complete":
        setSummary(data.summary);
        setDevices(data.devices || []);
        touch();
        break;

      case "bandwidth_update":
        setBandwidthHistory((prev) => {
          const next = [...prev, data];
          return next.slice(-120);
        });
        touch();
        break;

      case "alert":
        setAlerts((prev) => [data, ...prev].slice(0, 200));
        break;

      default:
        break;
    }
  }, []);

  const { connected } = useWebSocket(handleMessage);

  // Poll summary via REST as fallback when WS is unavailable
  const pollRef = useRef(null);
  useEffect(() => {
    if (!connected) {
      pollRef.current = setInterval(async () => {
        try {
          const [s, d, a] = await Promise.all([
            api.getSummary(),
            api.getDevices(),
            api.getAlerts(),
          ]);
          setSummary(s);
          setDevices(d);
          setAlerts(a);
          touch();
        } catch {}
      }, 5000);
    } else {
      clearInterval(pollRef.current);
    }
    return () => clearInterval(pollRef.current);
  }, [connected]);

  const acknowledgeAlert = useCallback(async (id) => {
    await api.acknowledgeAlert(id);
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    );
  }, []);

  const acknowledgeAll = useCallback(async () => {
    await api.acknowledgeAll();
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
  }, []);

  return {
    connected,
    summary,
    devices,
    alerts,
    bandwidthHistory,
    lastUpdated,
    acknowledgeAlert,
    acknowledgeAll,
  };
}
