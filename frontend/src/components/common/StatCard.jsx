import Icon from "./Icon.jsx";

export default function StatCard({ title, value, icon, tone, note }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-${tone}`}>
        <Icon name={icon} size={19} />
      </div>
      <div className="stat-copy">
        <p>{title}</p>
        <strong>{value}</strong>
        {note && <span>{note}</span>}
      </div>
    </article>
  );
}
