import { useState, useEffect } from "react";
import "./AuthPage.css";
import { setCurrentUser, resetUserAccountData, registerUserAccount, getUserAdminStatus } from "./marketplaceData";
import { api, setAuthToken } from "./api";

const SRI_LANKA_DISTRICTS = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya",
  "Galle", "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar",
  "Vavuniya", "Mullaitivu", "Batticaloa", "Ampara", "Trincomalee",
  "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla",
  "Monaragala", "Ratnapura", "Kegalle"
];

const PUBLIC_ROLES = [
  { id: "buyer", label: "Buyer", icon: "🛒", desc: "Purchase recyclables & raw materials" },
  { id: "seller", label: "Seller", icon: "🏭", desc: "List scrap, surplus & reusable stock" },
];

const ALL_ROLES = [
  ...PUBLIC_ROLES,
  { id: "admin", label: "Admin", icon: "⚙️", desc: "Platform operations & verification" },
];

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search).get("role");
      if (p === "buyer" || p === "seller") return p;
    } catch {

    }
    return "seller";
  });
  const [showPassword, setShowPassword] = useState(false);

  function getPostLoginRedirect(activeRole) {
    try {
      const redir = new URLSearchParams(window.location.search).get("redirect");
      if (redir && redir.startsWith("/") && activeRole === "buyer") {
        return redir;
      }
    } catch {

    }
    if (activeRole === "seller") return "/seller-dashboard";
    if (activeRole === "admin") return "/admin-dashboard";
    return "/buyer-profile";
  }
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [accountAlert, setAccountAlert] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    district: "Colombo",
    password: "",
    confirmPassword: "",
    rememberMe: true,
  });

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }

  function handleModeChange(newMode) {
    setMode(newMode);
    setAccountAlert(null);

    if (newMode === "signup" && role === "admin") {
      setRole("buyer");
    }
  }

  function handleInputChange(e) {
    const { name, value, type, checked } = e.target;
    if (name === "email") setAccountAlert(null);
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleGoogleCallback(response) {
    if (!response.credential) {
      showToast("Google sign in was cancelled or failed.");
      return;
    }

    showToast("Authenticating with Google...");
    try {
      const res = await api.googleLogin(response.credential, role);
      if (res.ok && res.data?.success) {
        const user = res.data.user;
        const localSt = getUserAdminStatus(user.email || user.id);
        if (localSt === "Deleted") {
          setAccountAlert({
            type: "deleted",
            title: "Profile Deleted by Admin",
            message: "Your user profile has been removed by the Revalora Administrator. You cannot sign in with this account.",
          });
          showToast("🚫 Your user profile has been deleted by the Administrator.");
          return;
        }
        if (localSt === "Blocked") {
          setAccountAlert({
            type: "blocked",
            title: "Account Blocked by Admin",
            message: "Your account has been suspended by the Revalora Administrator. Please contact support.",
          });
          showToast("🚫 Your account has been blocked by the Administrator.");
          return;
        }
        const activeRole = user.role || role;
        const userWithToken = { ...user, role: activeRole, token: res.data.token };
        setAuthToken(res.data.token);
        if (activeRole !== "admin") registerUserAccount(userWithToken);
        setCurrentUser(userWithToken);
        showToast(`Signed in as ${user.name} (${activeRole.toUpperCase()})! Redirecting...`);

        setTimeout(() => {
          window.location.href = getPostLoginRedirect(activeRole);
        }, 1100);
      } else {
        if (res.data?.code === "ACCOUNT_DELETED") {
          setAccountAlert({
            type: "deleted",
            title: "Profile Deleted by Admin",
            message: "Your user profile has been removed by the Revalora Administrator. You cannot sign in with this account.",
          });
        } else if (res.data?.code === "ACCOUNT_BLOCKED") {
          setAccountAlert({
            type: "blocked",
            title: "Account Blocked by Admin",
            message: "Your account has been suspended by the Revalora Administrator. Please contact support.",
          });
        }
        showToast(res.data?.message || "Google sign-in error.");
      }
    } catch {
      showToast("Unable to contact backend for Google authentication.");
    }
  }

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
    if (window.google?.accounts?.id && clientId) {
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCallback,
        });

        const btnEl = document.getElementById("rv-google-btn-container");
        if (btnEl) {
          btnEl.innerHTML = "";
          window.google.accounts.id.renderButton(btnEl, {
            theme: "outline",
            size: "large",
            width: 320,
            text: "continue_with",
            shape: "pill",
          });
        }
      } catch (err) {
        console.warn("Google GIS init:", err);
      }
    }
  }, [role, mode]);

  function handleGoogleCustomClick() {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
    if (!clientId) {
      showToast("Google Client ID needed. Please set VITE_GOOGLE_CLIENT_ID in frontend/.env!");
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      showToast("Google Identity Services is loading. Please try again.");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (mode === "forgot") {
      showToast(`Password reset link sent to ${formData.email || "your email"}!`);
      setTimeout(() => handleModeChange("login"), 1800);
      return;
    }

    if (mode === "signup") {

      if (role === "admin") {
        showToast("Admin accounts can only be provisioned by the Super Admin.");
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        showToast("Passwords do not match!");
        return;
      }

      try {
        const res = await api.register({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role,
          district: formData.district,
          phone: formData.phone,
        });

        if (res.ok && res.data?.success) {
          const userWithToken = { ...res.data.user, token: res.data.token };
          setAuthToken(res.data.token);
          resetUserAccountData(userWithToken);
          registerUserAccount(userWithToken);
          setCurrentUser(userWithToken);
          showToast(`Account created for ${userWithToken.name} (${role.toUpperCase()})! Redirecting...`);
          setTimeout(() => {
            window.location.href = getPostLoginRedirect(role);
          }, 1100);
          return;
        } else {
          showToast(res.data?.message || "Registration failed. Please verify your details.");
          return;
        }
      } catch (err) {
        console.error("Registration error:", err);
        showToast("Unable to reach backend server. Please verify your connection.");
        return;
      }
    }

    setAccountAlert(null);
    const preCheckStatus = getUserAdminStatus(formData.email);
    if (preCheckStatus === "Deleted") {
      setAccountAlert({
        type: "deleted",
        title: "Profile Deleted by Administrator",
        message: "Your user profile has been deleted by the Revalora Administrator. You can no longer log in to this account.",
      });
      showToast("🚫 Your user profile has been deleted by the Administrator.");
      return;
    }
    if (preCheckStatus === "Blocked") {
      setAccountAlert({
        type: "blocked",
        title: "Account Blocked by Administrator",
        message: "Your account has been blocked by the Revalora Administrator. Please contact support for assistance.",
      });
      showToast("🚫 Your account has been blocked by the Administrator.");
      return;
    }

    try {
      const res = await api.login(formData.email, formData.password);
      if (res.ok && res.data?.success) {
        const user = res.data.user;
        const userSt = getUserAdminStatus(user.email || user.id);
        if (userSt === "Deleted" || String(user.status || "").toLowerCase() === "deleted") {
          setAccountAlert({
            type: "deleted",
            title: "Profile Deleted by Administrator",
            message: "Your user profile has been deleted by the Revalora Administrator. You can no longer log in to this account.",
          });
          showToast("🚫 Your user profile has been deleted by the Administrator.");
          return;
        }
        if (userSt === "Blocked" || String(user.status || "").toLowerCase() === "blocked") {
          setAccountAlert({
            type: "blocked",
            title: "Account Blocked by Administrator",
            message: "Your account has been blocked by the Revalora Administrator. Please contact support for assistance.",
          });
          showToast("🚫 Your account has been blocked by the Administrator.");
          return;
        }

        const activeRole = user.role || role;
        const userWithToken = { ...user, role: activeRole, token: res.data.token };
        setAuthToken(res.data.token);
        if (activeRole !== "admin") registerUserAccount(userWithToken);
        setCurrentUser(userWithToken);
        showToast(`Signed in as ${user.name} (${activeRole.toUpperCase()})! Redirecting...`);

        setTimeout(() => {
          window.location.href = getPostLoginRedirect(activeRole);
        }, 1100);
        return;
      } else {
        if (res.data?.code === "ACCOUNT_DELETED") {
          setAccountAlert({
            type: "deleted",
            title: "Profile Deleted by Administrator",
            message: "Your user profile has been deleted by the Revalora Administrator. You can no longer log in to this account.",
          });
        } else if (res.data?.code === "ACCOUNT_BLOCKED") {
          setAccountAlert({
            type: "blocked",
            title: "Account Blocked by Administrator",
            message: "Your account has been blocked by the Revalora Administrator. Please contact support for assistance.",
          });
        }
        showToast(res.data?.message || "Invalid email or password. Please try again.");
        return;
      }
    } catch (err) {
      console.error("Login error:", err);
      showToast("Unable to reach backend server. Please verify your connection.");
      return;
    }
  }

  const currentRoles = mode === "signup" ? PUBLIC_ROLES : ALL_ROLES;

  return (
    <div className="rv-auth-wrapper">
      {toastMessage && (
        <div className="rv-auth-toast">
          <span>🌿</span> {toastMessage}
        </div>
      )}

      <div className="rv-auth-container">
        <aside className="rv-auth-showcase">
          <div className="rv-showcase-overlay" />

          <div className="rv-showcase-top">
            <a href="/" className="rv-showcase-brand">
              <img
                src="/auth-logo.png"
                alt="Revalora.lk"
                className="rv-showcase-logo"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </a>
            <span className="rv-showcase-badge">
              ♻️ Sri Lanka's Circular Marketplace
            </span>
          </div>

          <div className="rv-showcase-content">
            <span className="rv-showcase-eyebrow">A SUSTAINABLE TOMORROW</span>
            <h2 className="rv-showcase-title">
              Turn Recyclable Waste into High-Value Resources.
            </h2>
            <p className="rv-showcase-lead">
              Connecting verified Sri Lankan recyclers, scrap suppliers, and green manufacturers on one transparent platform.
            </p>

            <div className="rv-showcase-features">
              <div className="rv-feature-card">
                <div className="rv-feature-icon">🛡️</div>
                <div>
                  <h4>Verified Suppliers</h4>
                  <p>Quality-checked HDPE, PET, scrap metal, paper & textiles.</p>
                </div>
              </div>

              <div className="rv-feature-card">
                <div className="rv-feature-icon">🚚</div>
                <div>
                  <h4>Island-wide Bulk Logistics</h4>
                  <p>Real-time delivery coordination across all 25 districts.</p>
                </div>
              </div>

              <div className="rv-feature-card">
                <div className="rv-feature-icon">📈</div>
                <div>
                  <h4>Transparent Market Rates</h4>
                  <p>Direct quotation, bulk volume discounts & eco rebates.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rv-showcase-bottom">
            <div className="rv-metric-pill">
              <strong>4,200+ Tons</strong>
              <span>Diverted from Landfills</span>
            </div>
            <div className="rv-metric-divider" />
            <div className="rv-metric-pill">
              <strong>350+ Sellers</strong>
              <span>Island-wide Verified</span>
            </div>
          </div>
        </aside>

        <main className="rv-auth-main">
          <div className="rv-auth-nav">
            <a href="/" className="rv-auth-back-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to Home
            </a>
            <a href="/marketplace" className="rv-auth-mp-link">
              Browse Marketplace →
            </a>
          </div>

          <div className="rv-auth-card">
            <div className="rv-card-header">
              <div className="rv-role-badge">
                <span>{ALL_ROLES.find((r) => r.id === role)?.icon || "👤"}</span>
                <span>{ALL_ROLES.find((r) => r.id === role)?.label || "User"} Portal</span>
              </div>
              <h1 className="rv-card-title">
                {mode === "login"
                  ? "Welcome back"
                  : mode === "signup"
                  ? "Create your account"
                  : "Reset your password"}
              </h1>
              <p className="rv-card-subtitle">
                {mode === "login"
                  ? "Sign in to manage your orders, materials & eco earnings."
                  : mode === "signup"
                  ? "Register as a verified Buyer or Seller in Sri Lanka."
                  : "Enter your registered email and we'll send a recovery link."}
              </p>
            </div>

            {mode !== "forgot" && (
              <div className="rv-mode-switcher">
                <button
                  type="button"
                  className={`rv-mode-btn ${mode === "login" ? "active" : ""}`}
                  onClick={() => handleModeChange("login")}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`rv-mode-btn ${mode === "signup" ? "active" : ""}`}
                  onClick={() => handleModeChange("signup")}
                >
                  Create Account
                </button>
              </div>
            )}

            {mode !== "forgot" && (
              <div className="rv-role-selector">
                <div className="rv-role-selector-label">
                  {mode === "signup"
                    ? "REGISTER AS (ADMIN CANNOT BE CREATED PUBLICLY):"
                    : "I WANT TO SIGN IN AS:"}
                </div>
                <div className={`rv-role-pills rv-role-pills--${currentRoles.length}`}>
                  {currentRoles.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className={`rv-role-pill ${role === r.id ? "active" : ""}`}
                      onClick={() => setRole(r.id)}
                    >
                      <span className="rv-role-pill-icon">{r.icon}</span>
                      <span className="rv-role-pill-label">{r.label}</span>
                    </button>
                  ))}
                </div>
                {mode === "signup" && (
                  <div className="rv-admin-restricted-notice">
                    🔒 Admin accounts are granted exclusively by the Super Admin.
                  </div>
                )}
              </div>
            )}

            <div className="rv-auth-form-scroll">
              {accountAlert && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1.5px solid #ef4444",
                    borderRadius: 12,
                    padding: "12px 16px",
                    marginBottom: 16,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    color: "#991b1b",
                  }}
                >
                  <span style={{ fontSize: 20, lineHeight: 1.2 }}>
                    {accountAlert.type === "deleted" ? "🗑️" : "🚫"}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 3, color: "#7f1d1d" }}>
                      {accountAlert.title}
                    </div>
                    <div style={{ fontSize: 12.5, lineHeight: 1.45, color: "#991b1b" }}>
                      {accountAlert.message}
                    </div>
                  </div>
                </div>
              )}
              <form onSubmit={handleSubmit} className="rv-auth-form">
                {mode === "signup" && (
                  <div className="rv-field-group">
                    <label htmlFor="auth-name" className="rv-field-label">
                      Full Name / Business Name
                    </label>
                    <div className="rv-input-wrap">
                      <span className="rv-input-icon">👤</span>
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        className="rv-input"
                        placeholder="e.g. Kasun Perera or EcoPlast Lanka"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>
                )}

                {mode === "signup" && (
                  <div className="rv-field-row">
                    <div className="rv-field-group">
                      <label htmlFor="auth-district" className="rv-field-label">
                        District
                      </label>
                      <div className="rv-input-wrap">
                        <span className="rv-input-icon">📍</span>
                        <select
                          id="auth-district"
                          name="district"
                          className="rv-input rv-select"
                          value={formData.district}
                          onChange={handleInputChange}
                        >
                          {SRI_LANKA_DISTRICTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="rv-field-group">
                      <label htmlFor="auth-phone" className="rv-field-label">
                        Phone Number
                      </label>
                      <div className="rv-input-wrap">
                        <span className="rv-input-icon">📞</span>
                        <input
                          id="auth-phone"
                          name="phone"
                          type="tel"
                          className="rv-input"
                          placeholder="07X XXX XXXX"
                          value={formData.phone}
                          onChange={handleInputChange}
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="rv-field-group">
                  <label htmlFor="auth-email" className="rv-field-label">
                    Email Address
                  </label>
                  <div className="rv-input-wrap">
                    <span className="rv-input-icon">✉️</span>
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      className="rv-input"
                      placeholder="name@company.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                {mode === "signup" ? (
                  <div className="rv-field-row">
                    <div className="rv-field-group">
                      <label htmlFor="auth-pass" className="rv-field-label">
                        Password
                      </label>
                      <div className="rv-input-wrap">
                        <span className="rv-input-icon">🔒</span>
                        <input
                          id="auth-pass"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          className="rv-input"
                          placeholder="Min 8 chars"
                          minLength={8}
                          value={formData.password}
                          onChange={handleInputChange}
                          required
                        />
                        <button
                          type="button"
                          className="rv-pwd-toggle"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? "👁️" : "🙈"}
                        </button>
                      </div>
                    </div>

                    <div className="rv-field-group">
                      <label htmlFor="auth-confirm-pass" className="rv-field-label">
                        Confirm
                      </label>
                      <div className="rv-input-wrap">
                        <span className="rv-input-icon">🔐</span>
                        <input
                          id="auth-confirm-pass"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          className="rv-input"
                          placeholder="Repeat pass"
                          minLength={8}
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          required
                        />
                        <button
                          type="button"
                          className="rv-pwd-toggle"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          aria-label="Toggle confirm password visibility"
                        >
                          {showConfirmPassword ? "👁️" : "🙈"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  mode !== "forgot" && (
                    <div className="rv-field-group">
                      <div className="rv-label-row">
                        <label htmlFor="auth-pass" className="rv-field-label">
                          Password
                        </label>
                        <button
                          type="button"
                          className="rv-text-link"
                          onClick={() => handleModeChange("forgot")}
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="rv-input-wrap">
                        <span className="rv-input-icon">🔒</span>
                        <input
                          id="auth-pass"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          className="rv-input"
                          placeholder="••••••••"
                          minLength={6}
                          value={formData.password}
                          onChange={handleInputChange}
                          required
                        />
                        <button
                          type="button"
                          className="rv-pwd-toggle"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? "👁️" : "🙈"}
                        </button>
                      </div>
                    </div>
                  )
                )}

                {mode === "login" && (
                  <div className="rv-form-extra">
                    <label className="rv-checkbox-label">
                      <input
                        type="checkbox"
                        name="rememberMe"
                        checked={formData.rememberMe}
                        onChange={handleInputChange}
                      />
                      <span>Remember this device for 30 days</span>
                    </label>
                  </div>
                )}

                {mode === "signup" && (
                  <div className="rv-terms-note">
                    By registering, you agree to Revalora's{" "}
                    <a href="#">Terms of Service</a> & <a href="#">Privacy Policy</a>.
                  </div>
                )}

                <button type="submit" className="rv-auth-submit-btn">
                  <span>
                    {mode === "login"
                      ? `Sign In as ${role.toUpperCase()} →`
                      : mode === "signup"
                      ? `Register ${role.toUpperCase()} Account →`
                      : "Send Recovery Link →"}
                  </span>
                </button>
              </form>

              {mode !== "forgot" && (
                <>
                  <div className="rv-divider">
                    <span>or continue with</span>
                  </div>

                  <div id="rv-google-btn-container" style={{ width: "100%", display: "flex", justifyContent: "center" }}>
                    <button
                      type="button"
                      className="rv-google-btn"
                      onClick={handleGoogleCustomClick}
                    >
                      <svg className="rv-google-icon" viewBox="0 0 24 24" width="18" height="18">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="rv-card-footer">
              {mode === "forgot" ? (
                <button
                  type="button"
                  className="rv-footer-link-btn"
                  onClick={() => handleModeChange("login")}
                >
                  ← Back to Sign In
                </button>
              ) : mode === "login" ? (
                <p>
                  Don't have an account yet?{" "}
                  <button
                    type="button"
                    className="rv-footer-highlight"
                    onClick={() => handleModeChange("signup")}
                  >
                    Create free account
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="rv-footer-highlight"
                    onClick={() => handleModeChange("login")}
                  >
                    Sign In instead
                  </button>
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
