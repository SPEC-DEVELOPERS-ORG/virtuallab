const labels = {
  completed: "Completed",
  "in-progress": "In progress",
  "not-started": "Not started",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      {labels[status] || status}
    </span>
  );
}
