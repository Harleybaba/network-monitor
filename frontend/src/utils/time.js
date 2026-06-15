export function format(date) {
  if (!date) return "—";
  return new Date(date).toLocaleTimeString();
}

export function formatMs(ms) {
  if (ms === null || ms === undefined) return "—";
  return `${ms.toFixed(1)} ms`;
}

export function formatMbps(mbps) {
  if (mbps === null || mbps === undefined) return "—";
  if (mbps < 0.001) return "< 0.001 Mbps";
  return `${mbps.toFixed(3)} Mbps`;
}

export function timeAgo(iso) {
  if (!iso) return "never";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 5)   return "just now";
  if (diff < 60)  return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}
