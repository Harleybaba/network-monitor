export function StatusBadge({ status }) {
  const label = status ?? "unknown";
  return (
    <span className={`status-badge ${label}`}>
      <span className="status-dot" />
      {label.charAt(0).toUpperCase() + label.slice(1)}
    </span>
  );
}
