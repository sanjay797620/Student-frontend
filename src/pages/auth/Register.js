import React, { useState } from "react";
import "../../styles/Login.css";
import API from "../../services/api";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  ClipboardList,
  BarChart3,
} from "lucide-react";

function unwrap(res) {
  return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback;
}

// Only Admin accounts are created here. Counsellor, Trainer, and Student
// accounts are created by an Admin from inside the Admin panel — they
// don't self-register, so there's no role picker on this page.
export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    role: "admin",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      // POST /api/auth/register — router.post('/register', registerUser)
      const res = await API.post("/auth/register", {
        name: form.name,
        email: form.email,
        mobile: form.mobile,
        password: form.password,
        role: "admin",
      });
      const data = unwrap(res);

      if (data?.token) {
        // Some registerUser controllers log the user straight in.
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role || "admin");
        if (data.name) localStorage.setItem("name", data.name);
        navigate("/admin/dashboard");
      } else {
        // Others just confirm creation and expect a separate login.
        navigate("/", { state: { registered: true } });
      }
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't create the account. Try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* LEFT — FORM SIDE (white) */}
      <div className="login-form-side">
        <form className="login-card" onSubmit={handleRegister} noValidate>
          <div className="mini-brand-row">
            <div className="brand-mark">S</div>
            <span className="mini-brand-name">Sinfode</span>
          </div>

          <p className="welcome-to">Set up your</p>
          <h1 className="brand-title">Admin Account</h1>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          {/* NAME */}
          <div className="field-group">
            <label className="field-label">Full name</label>
            <div className="field pill">
              <User size={16} />
              <input
                type="text"
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={loading}
                required
              />
            </div>
          </div>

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
                disabled={loading}
                required
              />
            </div>
          </div>

          {/* MOBILE */}
          <div className="field-group">
            <label className="field-label">Mobile number</label>
            <div className="field pill">
              <Phone size={16} />
              <input
                type="text"
                placeholder="Enter your mobile number"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                disabled={loading}
                required
              />
            </div>
          </div>

          {/* PASSWORD */}
          <div className="field-group">
            <label className="field-label">Password</label>
            <div className="field pill">
              <Lock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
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

          {/* CONFIRM PASSWORD */}
          <div className="field-group">
            <label className="field-label">Confirm password</label>
            <div className="field pill">
              <Lock size={16} />
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                autoComplete="new-password"
                disabled={loading}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                tabIndex={0}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="submit-btn pill-btn">
            {loading ? "Creating account..." : "CREATE ACCOUNT"}
            {!loading && <ArrowRight size={16} />}
          </button>

          <p className="form-footer-link">
            Already have an account? <Link to="/">Log in</Link>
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
          <h3>Admin access</h3>
          <p>
            The admin account manages courses, batches, trainers,
            counsellors and students for your institute — everyone else
            is added from inside the admin panel, not through self-registration.
          </p>

          <h3>What you get</h3>
          <ul className="feature-list-dots">
            <li>
              <ShieldCheck size={15} />
              Full access to every panel
            </li>
            <li>
              <ClipboardList size={15} />
              Create trainer, counsellor & student logins
            </li>
            <li>
              <BarChart3 size={15} />
              Institute-wide reports & dashboards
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