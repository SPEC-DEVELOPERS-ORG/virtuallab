import StatCard from "../../components/common/StatCard.jsx";

function formatMetricValue(value, suffix = "") {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  return `${value}${suffix}`;
}

export default function TeacherSummaryCards({ summary, loading }) {
  if (loading) {
    return (
      <section className="dashboard-section" aria-label="Class summary metrics">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CLASS OVERVIEW</span>
            <h2>Performance summary</h2>
          </div>
        </div>
        <div className="stats-grid" aria-busy="true">
          {[0, 1, 2, 3].map((idx) => (
            <article className="teacher-skeleton-card" key={idx}>
              <span className="teacher-skeleton-block teacher-skeleton-icon" />
              <div className="teacher-skeleton-copy">
                <span className="teacher-skeleton-block teacher-skeleton-line-sm" />
                <span className="teacher-skeleton-block teacher-skeleton-line-lg" />
                <span className="teacher-skeleton-block teacher-skeleton-line-xs" />
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  const cards = [
    {
      title: "Active students",
      value: formatMetricValue(summary?.totalStudents),
      icon: "user",
      tone: "blue",
      note: summary ? "Students in report" : "Awaiting report data",
    },
    {
      title: "Completed labs",
      value: formatMetricValue(summary?.completedCount),
      icon: "check",
      tone: "green",
      note: summary ? "Submitted & scored" : "Awaiting report data",
    },
    {
      title: "Average score",
      value: formatMetricValue(summary?.averageScore, "%"),
      icon: "chart",
      tone: "amber",
      note: summary ? "Combined lab & quiz" : "Awaiting report data",
    },
    {
      title: "Mistakes logged",
      value: formatMetricValue(summary?.totalMistakes),
      icon: "bolt",
      tone: "slate",
      note: summary ? "Safety & step alerts" : "Awaiting report data",
    },
  ];

  return (
    <section className="dashboard-section" aria-label="Class summary metrics">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CLASS OVERVIEW</span>
          <h2>Performance summary</h2>
        </div>
      </div>
      <div className="stats-grid">
        {cards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            icon={card.icon}
            tone={card.tone}
            note={card.note}
          />
        ))}
      </div>
    </section>
  );
}
