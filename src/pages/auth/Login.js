import React, { useState } from "react";
import "../../styles/Login.css";
import API from "../../services/api";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  ClipboardList,
  BarChart3,
  CheckCircle2,
} from "lucide-react";

function unwrap(res) {
  return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback;
}

const ROLE_REDIRECTS = {
  admin: "/admin/dashboard",
  trainer: "/trainer/dashboard",
  counsellor: "/counsellor/dashboard",
  student: "/student/dashboard",
};

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValidEmail(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };

      const res = await API.post("/auth/login", payload);
      const data = unwrap(res);

      if (!data?.token) {
        setError("Login succeeded but no token was returned. Check your backend response shape.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      if (data.name) localStorage.setItem("name", data.name);

      navigate(ROLE_REDIRECTS[data.role] || "/");
    } catch (err) {
      setError(getErrorMessage(err, "Invalid credentials. Check your email and password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* LEFT — FORM SIDE (white) */}
      <div className="login-form-side">
        <form className="login-card" onSubmit={handleLogin} noValidate>
          <div className="mini-brand-row">
            <div className="brand-mark">S</div>
            <span className="mini-brand-name">Sinfode</span>
          </div>

          <p className="welcome-to">Welcome to</p>
          <h1 className="brand-title">Sinfode</h1>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          {/* EMAIL */}
          <div className="field-group">
            <label className="field-label">Email</label>
            <div className="field pill">
              <Mail size={16} />
              <input
                type="email"
                placeholder="Enter your email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                autoComplete="email"
                autoFocus
                disabled={loading}
                required
              />
              {isValidEmail(form.email) && (
                <CheckCircle2 size={16} className="valid-icon" />
              )}
            </div>
          </div>

          {/* PASSWORD */}
          <div className="field-group">
            <label className="field-label">Password</label>
            <div className="field pill">
              <Lock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="current-password"
                disabled={loading}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={0}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-meta-row">
            <label className="remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
          </div>

          <button type="submit" disabled={loading} className="submit-btn pill-btn">
            {loading ? "Logging in..." : "LOGIN"}
            {!loading && <ArrowRight size={16} />}
          </button>

          <p className="footnote-links">
            FAQ&nbsp;&nbsp;|&nbsp;&nbsp;Features&nbsp;&nbsp;|&nbsp;&nbsp;Support
          </p>
        </form>
      </div>

      {/* RIGHT — INFO SIDE (blue gradient with curve) */}
      <div className="login-info-side">
        <svg
          className="curve-divider"
          viewBox="0 0 200 800"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M200,0 C70,140 70,660 200,800 L0,800 L0,0 Z" fill="var(--paper-side)" />
        </svg>

        <div className="info-content">
          <h3>About Sinfode</h3>
          <p>
            Sinfode brings attendance, trainer logs, tasks and live reports
            together in one simple dashboard — built for training institutes
            that want real-time visibility across every batch and role.
          </p>

          <h3>Features</h3>
          <ul className="feature-list-dots">
            <li>
              <ShieldCheck size={15} />
              Role-based access for all users
            </li>
            <li>
              <ClipboardList size={15} />
              Attendance & trainer logs
            </li>
            <li>
              <BarChart3 size={15} />
              Live reports & dashboards
            </li>
          </ul>
        </div>

        <div className="illustration" aria-hidden="true">
          <svg viewBox="0 0 400 240" width="100%" height="100%">
            <circle cx="330" cy="46" r="26" fill="#FFD873" />
            <ellipse cx="70" cy="60" rx="34" ry="16" fill="#EAF1FF" opacity="0.85" />
            <ellipse cx="120" cy="45" rx="26" ry="12" fill="#EAF1FF" opacity="0.7" />
            <rect x="0" y="205" width="400" height="35" fill="#4E8F55" />
            <rect x="150" y="150" width="90" height="60" rx="4" fill="#E4574C" />
            <polygon points="145,150 195,110 245,150" fill="#8C2E27" />
            <rect x="182" y="172" width="20" height="38" fill="#7A1F1A" />
            <rect x="60" y="205" width="6" height="30" fill="#B0895A" />
            <rect x="90" y="205" width="6" height="30" fill="#B0895A" />
            <rect x="120" y="205" width="6" height="30" fill="#B0895A" />
            <rect x="60" y="205" width="66" height="4" fill="#B0895A" />
            <circle cx="290" cy="200" r="10" fill="#FFF6E5" />
            <circle cx="292" cy="196" r="3" fill="#E4574C" />
            <circle cx="310" cy="203" r="9" fill="#FFF6E5" />
            <circle cx="312" cy="199" r="2.6" fill="#E4574C" />
          </svg>
        </div>
      </div>
    </div>
  );
}