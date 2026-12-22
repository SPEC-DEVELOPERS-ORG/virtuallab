import Icon from "../../components/common/Icon.jsx";
import { useAuth } from "../../context/useAuth.js";

export default function WelcomeSection() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there";

  return (
    <section className="welcome-panel">
      <div className="welcome-copy">
        <span className="eyebrow">YOUR LEARNING JOURNEY</span>
        <h1>
          Welcome, {firstName} <span>✦</span>
        </h1>
        <p>Curiosity is your best lab tool. Ready to discover something new?</p>
        <div className="welcome-tip">
          <Icon name="bolt" size={17} />
          <span>
            <strong>Today’s thought:</strong> Every great scientist starts with
            a question.
          </span>
        </div>
      </div>
      <div className="welcome-art" aria-hidden="true">
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <div className="atom-core">✦</div>
        <span className="atom-dot dot-one" />
        <span className="atom-dot dot-two" />
        <span className="atom-dot dot-three" />
      </div>
    </section>
  );
}
