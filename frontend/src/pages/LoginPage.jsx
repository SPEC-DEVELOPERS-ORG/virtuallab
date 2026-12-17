import { Link } from "react-router-dom";
import Icon from "../components/common/Icon.jsx";
import LoginForm from "../features/auth/LoginForm.jsx";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <Link to="/dashboard" className="auth-brand">
        <span className="brand-mark">
          <Icon name="flask" size={22} />
        </span>
        <span>
          Virtual<span>Lab</span>
        </span>
      </Link>
      <section className="auth-card">
        <div className="auth-intro">
          <span className="eyebrow">WELCOME BACK</span>
          <h1>Continue your discovery.</h1>
          <p>Sign in to pick up where your next great experiment begins.</p>
        </div>
        <LoginForm />
      </section>
      <p className="auth-footer">
        Learning science, one experiment at a time <span>·</span> Ethiopia
      </p>
    </main>
  );
}
