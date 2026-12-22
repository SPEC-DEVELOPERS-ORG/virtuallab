import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import { useAuth } from "../../context/useAuth.js";

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const formData = new FormData(form);

    const credentials = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    setLoading(true);
    setError("");

    try {
      const user = await login(credentials);
      const defaultDestination =
        user.role === "teacher" ? "/experiments" : "/dashboard";
      navigate(location.state?.from?.pathname || defaultDestination, {
        replace: true,
      });
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          "Unable to sign in. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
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
        {loading ? "Signing in..." : "Sign in"}
        <Icon name="arrow" size={18} />
      </Button>

      <p className="auth-switch">
        New to VirtualLab? <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}
