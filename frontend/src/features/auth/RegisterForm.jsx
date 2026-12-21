import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import { useAuth } from "../../context/useAuth.js";

export default function RegisterForm() {
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const formData = new FormData(form);

    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    if (password !== confirmPassword) {
      setError("Your passwords do not match. Please check and try again.");
      return;
    }

    const userData = {
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      password,
      role: formData.get("role"),
    };

    setLoading(true);
    setError("");

    try {
      const user = await register(userData);
      const defaultDestination =
        user.role === "teacher" ? "/experiments" : "/dashboard";
      navigate(location.state?.from?.pathname || defaultDestination, {
        replace: true,
      });
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          "Unable to create your account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="auth-form register-form" onSubmit={handleSubmit}>
      <label className="form-field">
        Full name
        <input
          name="fullName"
          placeholder="e.g. Abebe Bekele"
          autoComplete="name"
          minLength="2"
          maxLength="100"
          required
        />
      </label>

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
        I am a
        <select name="role" defaultValue="student">
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
        </select>
      </label>

      <div className="form-grid-two">
        <label className="form-field">
          Password
          <span className="password-field">
            <input
              type={showPasswords ? "text" : "password"}
              name="password"
              placeholder="6+ characters"
              minLength="6"
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
              onClick={() => setShowPasswords((value) => !value)}
            >
              <Icon name={showPasswords ? "eyeOff" : "eye"} size={18} />
            </button>
          </span>
        </label>

        <label className="form-field">
          Confirm password
          <input
            type={showPasswords ? "text" : "password"}
            name="confirmPassword"
            placeholder="Repeat password"
            minLength="6"
            autoComplete="new-password"
            required
          />
        </label>
      </div>

      {error && (
        <p className="form-message" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" className="auth-submit" disabled={loading}>
        {loading ? "Creating account..." : "Create account"}
        <Icon name="arrow" size={18} />
      </Button>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}
