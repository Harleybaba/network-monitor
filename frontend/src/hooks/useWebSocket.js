import { useEffect, useRef, useState, useCallback } from "react";

const WS_URL = import.meta.env.VITE_WS_URL || `ws://${location.host}/ws`;

export function useWebSocket(onMessage) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [reconnectCount, setReconnectCount] = useState(0);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setReconnectCount(0);
    };

    ws.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        onMessageRef.current?.(payload);
      } catch {}
    };

    ws.onerror = () => setConnected(false);

    ws.onclose = () => {
      setConnected(false);
      // Exponential backoff reconnect
      const delay = Math.min(1000 * 2 ** reconnectCount, 30000);
      setTimeout(() => {
        setReconnectCount((c) => c + 1);
        connect();
      }, delay);
    };
  }, [reconnectCount]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, []);

  const send = useCallback((data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  return { connected, send };
}
