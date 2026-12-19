import { Link } from "react-router-dom";
import Icon from "../components/common/Icon.jsx";
import RegisterForm from "../features/auth/RegisterForm.jsx";

export default function RegisterPage() {
  return (
    <main className="auth-page auth-page-register">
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
          <span className="eyebrow">YOUR LAB STARTS HERE</span>
          <h1>Make room for curiosity.</h1>
          <p>
            Create your learning account and start exploring science hands-on.
          </p>
        </div>
        <RegisterForm />
      </section>
      <p className="auth-footer">
        Learning science, one experiment at a time <span>·</span> Ethiopia
      </p>
    </main>
  );
}
