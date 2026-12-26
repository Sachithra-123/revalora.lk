import { useState, useEffect, useRef } from "react";
import "./Navbar.css";
import {
  getMarketplaceOrders,
  getMarketplacePromotions,
  getMarketplaceNotifications,
  markAllNotificationsRead,
  getCurrentUser,
  setCurrentUser,
} from "./marketplaceData";

export default function Navbar({ active = "home", onOpenInquiries = null }) {
  const [orders, setOrders] = useState(() => getMarketplaceOrders());
  const [promotions, setPromotions] = useState(() => getMarketplacePromotions());
  const [notifications, setNotifications] = useState(() => getMarketplaceNotifications());
  const [currentUser, setUserState] = useState(() => getCurrentUser());
  const [promoIndex, setPromoIndex] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [liveToast, setLiveToast] = useState(null);
  const [lang, setLang] = useState(() => localStorage.getItem("revalora_lang") || "en");
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("revalora_theme") === "dark");
  const notifRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle("rv-dark-mode", darkMode);
    localStorage.setItem("revalora_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  function toggleLang() {
    const next = lang === "en" ? "si" : "en";
    setLang(next);
    localStorage.setItem("revalora_lang", next);
    window.dispatchEvent(new CustomEvent("revalora_lang_changed", { detail: next }));
  }

  const activePromos = promotions.filter((p) => p.status !== "Expired");
  const promoList = activePromos.length > 0 ? activePromos : promotions;
  const activePromo = promoList[promoIndex % Math.max(1, promoList.length)] || promotions[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (promoList.length <= 1) return;
    const timer = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % promoList.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [promoList.length]);

  useEffect(() => {
    function syncData() {
      setOrders(getMarketplaceOrders());
      setNotifications(getMarketplaceNotifications());
      setPromotions(getMarketplacePromotions());
      setUserState(getCurrentUser());
    }
    function handleLiveToast(e) {
      if (e.detail) {
        setLiveToast(e.detail);
        setNotifications(getMarketplaceNotifications());
        setTimeout(() => setLiveToast(null), 4500);
      }
    }

    function handleLangChanged(e) {
      if (e.detail) setLang(e.detail);
      else setLang(localStorage.getItem("revalora_lang") || "en");
    }

    window.addEventListener("storage", syncData);
    window.addEventListener("revalora_notifs_updated", syncData);
    window.addEventListener("revalora_promos_updated", syncData);
    window.addEventListener("revalora_auth_updated", syncData);
    window.addEventListener("revalora_live_toast", handleLiveToast);
    window.addEventListener("revalora_lang_changed", handleLangChanged);

    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("storage", syncData);
      window.removeEventListener("revalora_notifs_updated", syncData);
      window.removeEventListener("revalora_promos_updated", syncData);
      window.removeEventListener("revalora_auth_updated", syncData);
      window.removeEventListener("revalora_live_toast", handleLiveToast);
      window.removeEventListener("revalora_lang_changed", handleLangChanged);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleMarkAllRead() {
    const updated = markAllNotificationsRead();
    setNotifications(updated);
  }

  function handleLogout(e) {
    e.preventDefault();
    setCurrentUser(null);
    setUserState(null);
  }

  function handleAboutClick(e) {
    e.preventDefault();
    const el = document.getElementById("about");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = "/#about";
    }
  }

  function handleInquiriesClick() {
    if (onOpenInquiries) {
      onOpenInquiries();
    } else {
      window.location.href = "/marketplace?inquiries=true";
    }
  }

  const userPortalHref =
    currentUser?.role === "admin"
      ? "/admin-dashboard"
      : currentUser?.role === "seller"
      ? "/seller-dashboard"
      : "/buyer-profile";

  return (
    <header className="revalora-header-wrapper">
      <div className="revalora-topstrip">
        <div className="revalora-topstrip-left">
          <span>♻️ Sri Lanka's Verified Circular Marketplace</span>
          {activePromo && (
            <span
              key={activePromo.id}
              className="revalora-topstrip-promo rv-ticker-fade"
              onClick={() => {
                window.location.href = activePromo.link || "/marketplace";
              }}
              title="Click to claim offer"
            >
              <span>{activePromo.badge || "🍃 Special Offer"}:</span>
              <strong>{activePromo.title}</strong>
              {promoList.length > 1 && (
                <small className="rv-ticker-step">
                  ({(promoIndex % promoList.length) + 1}/{promoList.length})
                </small>
              )}
            </span>
          )}
        </div>
        <div className="revalora-topstrip-links">
          <button
            type="button"
            onClick={toggleLang}
            data-no-i18n="true"
            style={{
              background: "#dcfce7",
              border: "1px solid #86efac",
              color: "#166534",
              borderRadius: "999px",
              padding: "2px 8px",
              fontSize: "11px",
              fontWeight: 800,
              cursor: "pointer",
            }}
            title="Switch Language (English / සිංහල)"
          >
            🌐 {lang === "en" ? "සිංහල" : "EN"}
          </button>
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            data-no-i18n="true"
            style={{
              background: darkMode ? "#1e293b" : "#f1f5f9",
              border: "1px solid #cbd5e1",
              color: darkMode ? "#f8fafc" : "#0f172a",
              borderRadius: "999px",
              padding: "2px 8px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
            }}
            title="Toggle Dark / Light Mode"
          >
            {darkMode ? "☀️ Light" : "🌙 Dark"}
          </button>
          <span className="revalora-pipe">|</span>
          <a href="/buyer-profile">Buyer Hub</a>
          <span className="revalora-pipe">|</span>
          <a href="/seller-dashboard">Seller Centre</a>
          <span className="revalora-pipe">|</span>
          <a href="/admin-dashboard">Admin Portal</a>
          <span className="revalora-pipe">|</span>
          {currentUser ? (
            <span className="rv-top-user-chip">
              <a href={userPortalHref} style={{ fontWeight: 700, color: "#166534" }}>
                👤 {currentUser.name} ({currentUser.role?.toUpperCase()})
              </a>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  background: "none",
                  border: "none",
                  color: "#dc2626",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  marginLeft: "6px",
                }}
              >
                Logout
              </button>
            </span>
          ) : (
            <a href="/login" style={{ fontWeight: 700, color: "#166534" }}>
              Account Login
            </a>
          )}
        </div>
      </div>

      <nav className="revalora-navbar">
        <a className="revalora-brand" href="/">
          <img
            src="/auth-logo.png"
            alt="Revalora.lk"
            className="revalora-brand-logo-img"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </a>

        <div className="revalora-nav-links">
          <a
            href="/"
            className={`revalora-nav-link ${active === "home" ? "active" : ""}`}
          >
            Home
          </a>
          <a
            href="/marketplace"
            className={`revalora-nav-link ${active === "marketplace" ? "active" : ""}`}
          >
            Marketplace
          </a>
          <a
            href="/categories"
            className={`revalora-nav-link ${active === "categories" ? "active" : ""}`}
          >
            Categories
          </a>
          <a
            href="/#about"
            className={`revalora-nav-link ${active === "about" ? "active" : ""}`}
            onClick={handleAboutClick}
          >
            About Us
          </a>
        </div>

        <div className="revalora-nav-actions">
          <div className="rv-notif-wrap" ref={notifRef}>
            <button
              type="button"
              className={`rv-notif-bell-btn ${unreadCount > 0 ? "has-unread" : ""}`}
              onClick={() => setNotifOpen(!notifOpen)}
              title="Notifications & Updates"
              aria-label="Notifications"
            >
              <span className="rv-bell-icon">🔔</span>
              {unreadCount > 0 && <span className="rv-notif-badge">{unreadCount}</span>}
            </button>

            {notifOpen && (
              <div className="rv-notif-dropdown">
                <div className="rv-notif-hd">
                  <div className="rv-notif-hd-left">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <span className="rv-notif-pill">{unreadCount} new</span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="rv-notif-read-all"
                      onClick={handleMarkAllRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="rv-notif-list">
                  {notifications.map((n) => (
                    <a
                      key={n.id}
                      href={n.link || "/marketplace"}
                      className={`rv-notif-item ${!n.read ? "unread" : ""}`}
                      onClick={() => setNotifOpen(false)}
                    >
                      <div className="rv-notif-icon-col">{n.icon || "📢"}</div>
                      <div className="rv-notif-body">
                        <div className="rv-notif-title-row">
                          <strong className="rv-notif-item-title">{n.title}</strong>
                          <span className="rv-notif-item-time">{n.time}</span>
                        </div>
                        <p className="rv-notif-item-desc">{n.desc}</p>
                      </div>
                    </a>
                  ))}
                </div>

                <div className="rv-notif-ft">
                  <a href="/buyer-profile" onClick={() => setNotifOpen(false)}>
                    View Order Details in Buyer Hub →
                  </a>
                </div>
              </div>
            )}
          </div>

          <button
            className="revalora-inquiries-btn"
            onClick={handleInquiriesClick}
            title="View placed orders & inquiries"
          >
            <span>✉️</span>
            <span>My Inquiries</span>
            <span className="revalora-inquiries-count">{orders.length}</span>
          </button>

          <a href="/seller-dashboard" className="revalora-sell-btn">
            <span>+</span> <span>Sell Materials</span>
          </a>
        </div>
      </nav>

      {liveToast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 10000,
            background: "#0f291a",
            color: "#ffffff",
            padding: "14px 18px",
            borderRadius: 14,
            boxShadow: "0 16px 36px rgba(0,0,0,0.28)",
            border: "1.5px solid #22c55e",
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
            maxWidth: 360,
          }}
        >
          <span style={{ fontSize: 22 }}>{liveToast.icon || "🔔"}</span>
          <div style={{ flex: 1 }}>
            <strong style={{ display: "block", fontSize: 13.5, color: "#86efac", marginBottom: 2 }}>
              {liveToast.title}
            </strong>
            <span style={{ fontSize: 12, color: "#e2e8f0", lineHeight: 1.45, display: "block" }}>
              {liveToast.desc}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: 14 }}
          >
            ✕
          </button>
        </div>
      )}
    </header>
  );
}
