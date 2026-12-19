import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setLoading(true);
    setError(
      "Sign-in is not connected yet. Your account will be available when authentication is integrated.",
    );
    setLoading(false);
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label className="form-field">
        Email address
        <input
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
      </label>
      <label className="form-field">
        Password
        <span className="password-field">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            minLength="8"
            required
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((value) => !value)}
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
          </button>
        </span>
      </label>
      <div className="form-options">
        <label className="check-label">
          <input type="checkbox" name="remember" />
          Remember me
        </label>
        <a href="mailto:support@virtuallab.edu.et?subject=Password%20help">
          Forgot password?
        </a>
      </div>
      {error && (
        <p className="form-message" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" className="auth-submit" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
        <Icon name="arrow" size={18} />
      </Button>
      <p className="auth-switch">
        New to VirtualLab? <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}
