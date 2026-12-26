import { useState } from "react";
import "./Footer.css";

const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://facebook.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/>
      </svg>
    ),
  },
  {
    name: "TikTok",
    href: "https://tiktok.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.75a4.85 4.85 0 01-1.01-.06z"/>
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "https://instagram.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://youtube.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
      </svg>
    ),
  },
  {
    name: "Threads",
    href: "https://threads.net",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.5 12.068V12c.024-7.43 4.41-11.5 10.476-11.5h.045c4.722.027 8.315 2.295 9.535 6.055l-2.188.722c-.9-2.723-3.517-4.47-7.363-4.497h-.03c-4.885 0-8.245 3.024-8.268 9.238v.02c0 2.944.662 5.27 1.913 6.718 1.16 1.348 2.953 2.087 5.33 2.104.035 0 .067.002.1.002 2.08 0 4.003-.53 5.32-2.178.77-.958 1.234-2.32 1.38-4.047h-4.21v-2.22h6.507l-.007.138c-.022.42-.033.842-.033 1.264 0 2.33-.605 4.36-1.75 5.875-1.453 1.89-3.605 2.886-6.17 2.906z"/>
      </svg>
    ),
  },
  {
    name: "X",
    href: "https://x.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    ),
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
      </svg>
    ),
  },
];

const MARKETPLACE_ITEMS = [
  {
    icon: "♻️",
    title: "Buy Recyclable Materials",
    sub: "Give waste a new life",
    href: "/marketplace",
  },
  {
    icon: "🌿",
    title: "Sell Reusable Materials",
    sub: "Earn from what you have",
    href: "/seller-dashboard",
  },
  {
    icon: "💚",
    title: "Support a Greener Future",
    sub: "Together for a cleaner planet",
    href: "/categories",
  },
];

function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubscribe(e) {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 3000);
    }
  }

  return (
    <footer className="rv-footer" id="about">
      <div className="rv-footer-leaf rv-footer-leaf--left" aria-hidden="true" />
      <div className="rv-footer-leaf rv-footer-leaf--right" aria-hidden="true" />

      <div className="rv-footer-inner">
        <div className="rv-footer-brand">
          <div className="rv-footer-logo-wrap">
            <img
              src="/auth-logo.png"
              alt="Revalora.lk"
              className="rv-footer-logo"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </div>
          <p className="rv-footer-desc">
            Turning waste into value through<br />
            technology and sustainability.
          </p>
          <div className="rv-footer-social">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.name}
                href={s.href}
                className="rv-social-circle"
                title={s.name}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div className="rv-footer-col">
          <div className="rv-footer-col-head">
            <span className="rv-col-head-icon">🍃</span>
            <span>Quick Links</span>
          </div>
          <ul className="rv-footer-links">
            <li><a href="/">Home</a></li>
            <li><a href="/categories">Categories</a></li>
            <li><a href="/marketplace">Marketplace</a></li>
            <li><a href="/seller-dashboard">Sell Materials</a></li>
            <li><a href="/login">Account Login</a></li>
            <li><a href="/admin-dashboard">Admin Portal</a></li>
          </ul>
        </div>

        <div className="rv-footer-col">
          <div className="rv-footer-col-head">
            <span className="rv-col-head-icon">🏪</span>
            <span>Our Marketplace</span>
          </div>
          <div className="rv-mp-list">
            {MARKETPLACE_ITEMS.map((item) => (
              <a key={item.title} href={item.href} className="rv-mp-item">
                <div className="rv-mp-icon-circle">{item.icon}</div>
                <div>
                  <div className="rv-mp-title">{item.title}</div>
                  <div className="rv-mp-sub">{item.sub}</div>
                </div>
              </a>
            ))}
          </div>
        </div>

        <div className="rv-footer-col rv-footer-contact">
          <div className="rv-footer-col-head">
            <span className="rv-col-head-icon">✉️</span>
            <span>Contact Us</span>
          </div>

          <div className="rv-contact-row">
            <span className="rv-contact-ico">📍</span>
            <div>
              <div className="rv-contact-main">Galle Head Office, 2nd Floor</div>
              <div className="rv-contact-sub">Galle City Center, Sri Lanka</div>
            </div>
          </div>

          <div className="rv-contact-row">
            <span className="rv-contact-ico">📞</span>
            <div>
              <a href="tel:+94785233869" className="rv-contact-main rv-contact-link">
                +94 78 523 3869
              </a>
            </div>
          </div>

          <div className="rv-contact-row">
            <span className="rv-contact-ico">✉️</span>
            <div>
              <a href="mailto:revalora.lk@gmail.com" className="rv-contact-main rv-contact-link">
                revalora.lk@gmail.com
              </a>
            </div>
          </div>

          <div className="rv-contact-row">
            <span className="rv-contact-ico">✨</span>
            <div className="rv-contact-sub">Let's build a greener future together.</div>
          </div>

          <form className="rv-subscribe-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              className="rv-subscribe-input"
              placeholder="Subscribe for latest updates"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="rv-subscribe-btn">
              {subscribed ? "✓" : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                  <line x1="22" y1="2" x2="11" y2="13"/>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              )}
              {subscribed ? "Done!" : "Subscribe"}
            </button>
          </form>
        </div>
      </div>

      <div className="rv-footer-bottom">
        <div className="rv-bottom-left">
          <span className="rv-bottom-recycle">♻️</span>
          © {new Date().getFullYear()} Revalora.lk. All rights reserved.
        </div>
        <div className="rv-bottom-right">
          <span className="rv-bottom-recycle">♻️</span>
          Recycle Today, Protect Tomorrow 🌱
        </div>
      </div>
    </footer>
  );
}

export default Footer;
