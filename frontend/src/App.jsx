import { useEffect, useState } from "react";
import "./App.css";
import AuthPage from "./AuthPage";
import BuyerProfile from "./BuyerProfile";
import { SellerDashboard, SellerProfile, SellerOrders, SellerPayouts, SellerAnalytics, SellerMessages, SellerReviews, SellerSupport } from "./SellerPages";
import AdminPanel from "./AdminPanel";
import MarketplacePage from "./MarketplacePage";
import CategoriesPage from "./CategoriesPage";
import Navbar from "./Navbar";
import Footer from "./Footer";
import PromoCarousel from "./PromoCarousel";
import { getMarketplaceMaterials, getCurrentUser, syncMaterialsFromBackend, syncOrdersFromBackend } from "./marketplaceData";
import { applyDomLanguage } from "./i18n";
import AnimatedBackground from "./AnimatedBackground";

const categories = [
  { name: "Plastic", image: "/categories/plastic.jpg" },
  { name: "Paper", image: "/categories/paper.jpg" },
  { name: "Glass", image: "/categories/glass.jpg" },
  { name: "Metal", image: "/categories/metal.jpg" },
  { name: "Wood", image: "/categories/wood.jpg" },
  { name: "Organic", image: "/categories/organic.jpg" },
];

const CATEGORY_BG_COLORS = {
  plastic: "#dcfce7",
  "paper & cardboard": "#fef3c7",
  paper: "#fef3c7",
  glass: "#dbeafe",
  "metal & scrap": "#f3e8ff",
  metal: "#f3e8ff",
  wood: "#fef9c3",
  organic: "#ecfdf5",
};

function HomePage() {
  const [liveMaterials, setLiveMaterials] = useState(() =>
    getMarketplaceMaterials().filter((m) => m.status !== "Rejected")
  );

  useEffect(() => {
    function syncHomeMaterials() {
      setLiveMaterials(getMarketplaceMaterials().filter((m) => m.status !== "Rejected"));
    }
    window.addEventListener("storage", syncHomeMaterials);
    window.addEventListener("revalora_materials_updated", syncHomeMaterials);
    return () => {
      window.removeEventListener("storage", syncHomeMaterials);
      window.removeEventListener("revalora_materials_updated", syncHomeMaterials);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash === "#about") {
      setTimeout(() => {
        const el = document.getElementById("about");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 120);
    }
  }, []);

  return (
    <div className="app">
      <Navbar active={window.location.hash === "#about" ? "about" : "home"} />

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              ♻ A smarter way to recycle
            </span>

            <h1>
              Turn Waste Into
              <span> Value.</span>
            </h1>

            <p>
              Discover recyclable materials, connect with sellers,
              and give valuable resources a second life.
            </p>

            <div className="hero-actions">
              <a className="primary-btn" href="/marketplace">
                Explore Marketplace →
              </a>
              <a className="secondary-btn" href="/categories">
                Browse Categories
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>Eco-friendly</strong>
                <small>Better choices for our planet</small>
              </div>
              <div>
                <strong>Island-wide</strong>
                <small>Connect across Sri Lanka</small>
              </div>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingBottom: 0 }}>
          <PromoCarousel intervalMs={5000} />
        </section>

        <section className="categories section" id="categories">
          <div className="section-heading">
            <div>
              <span className="section-label">EXPLORE MATERIALS</span>
              <h2>Shop by Category</h2>
            </div>
            <a href="/categories">View all materials →</a>
          </div>

          <div className="category-grid">
            {categories.map((category) => (
              <button
                className="category-card"
                key={category.name}
                onClick={() => {
                  window.location.href = `/marketplace?category=${encodeURIComponent(category.name)}`;
                }}
              >
                <img
                  src={category.image}
                  alt={category.name}
                  className="category-image"
                />
                <strong>{category.name}</strong>
              </button>
            ))}
          </div>
        </section>

        <section className="products section" id="products">
          <div className="section-heading">
            <div>
              <span className="section-label">GOOD FOR YOU, GOOD FOR EARTH</span>
              <h2>Featured Materials</h2>
            </div>
            <a href="/marketplace">Explore all ({liveMaterials.length}) →</a>
          </div>

          {liveMaterials.length > 0 ? (
            <div className="product-grid">
              {liveMaterials.slice(0, 8).map((product) => {
                const bgColor =
                  product.color ||
                  CATEGORY_BG_COLORS[String(product.category || "").toLowerCase()] ||
                  "#dcfce7";
                const sellerName =
                  typeof product.seller === "string"
                    ? product.seller
                    : product.seller?.name || "Verified Seller";
                const stockQty = Number(product.stock ?? product.qty ?? 0);

                return (
                  <article className="product-card" key={product.id || product.name}>
                    <div
                      className="product-image"
                      style={{ backgroundColor: bgColor }}
                    >
                      <img
                        src={product.image || product.photo || "/categories/plastic.jpg"}
                        alt={product.name}
                        className="featured-product-img"
                      />
                      <span className="eco-badge">
                        {stockQty > 0 ? `♻ ${stockQty.toLocaleString()} ${product.unit || "kg"}` : "♻ Reusable"}
                      </span>
                    </div>

                    <div className="product-info">
                      <small>{product.category} • {sellerName}</small>
                      <h3>{product.name}</h3>
                      <div className="product-price">
                        <strong>Rs. {product.price}</strong>
                        <span>/ {product.unit || "kg"}</span>
                      </div>
                      <button
                        className="add-btn"
                        onClick={() => {
                          window.location.href = `/marketplace?search=${encodeURIComponent(product.name)}`;
                        }}
                      >
                        View Material →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                background: "#ffffff",
                border: "1.5px dashed #cbd5e1",
                borderRadius: 18,
                padding: "42px 24px",
                textAlign: "center",
                maxWidth: 680,
                margin: "0 auto",
              }}
            >
              <div style={{ fontSize: 36, marginBottom: 10 }}>♻️</div>
              <h3 style={{ margin: "0 0 8px", fontSize: 19, color: "#0f172a" }}>
                No User Materials Listed Yet
              </h3>
              <p style={{ margin: "0 0 18px", fontSize: 14, color: "#64748b", lineHeight: 1.55 }}>
                Featured materials added by registered sellers will appear here automatically.
              </p>
              <a
                href="/seller-dashboard"
                className="primary-btn"
                style={{ display: "inline-block", textDecoration: "none" }}
              >
                + List Your Material →
              </a>
            </div>
          )}
        </section>

        <section className="seller-banner" id="sell-with-revalora">
          <div>
            <span className="section-label">JOIN THE ECO MOVEMENT</span>
            <h2>Have materials to sell?</h2>
            <p>Connect with buyers and turn unused resources into value.</p>
          </div>
          <button
            className="sell-btn"
            onClick={() => {
              window.location.href = "/seller-dashboard";
            }}
          >
            Become a Seller →
          </button>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function RoleProtectedRoute({ requiredRole, roleLabel, children }) {
  const [user] = useState(() => getCurrentUser());

  if (user && user.role === requiredRole) {
    return children;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f8f5", padding: 24, fontFamily: "inherit" }}>
      <div style={{ maxWidth: 460, width: "100%", background: "#ffffff", borderRadius: 18, border: "1.5px solid #d5e6d9", padding: "32px 28px", boxShadow: "0 16px 40px rgba(15,36,22,0.08)", textAlign: "center" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#e3f5e8", color: "#195230", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 26, marginBottom: 14 }}>
          🔒
        </div>
        <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", color: "#2d7a47", textTransform: "uppercase" }}>
          ROLE-BASED ACCESS PROTECTION
        </p>
        <h2 style={{ margin: "6px 0 10px", fontSize: 22, color: "#122417" }}>
          {roleLabel} Access Required
        </h2>
        <p style={{ margin: "0 0 22px", fontSize: 13.5, color: "#536e5a", lineHeight: 1.55 }}>
          {user
            ? `You are currently signed in as "${user.name}" (${user.role.toUpperCase()}). Please sign in with an authorized ${roleLabel} account to access this portal.`
            : `Please sign in with a ${roleLabel} account to access this portal.`}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <a
            href="/login"
            style={{ padding: "12px 18px", borderRadius: 10, border: "none", background: "#1b5e38", color: "#ffffff", fontWeight: 700, fontSize: 13.5, textDecoration: "none", display: "block" }}
          >
            Sign In with {roleLabel} Account →
          </a>
          <a
            href="/"
            style={{ marginTop: 4, fontSize: 12.5, color: "#68826f", textDecoration: "none", fontWeight: 600 }}
          >
            ← Back to Revalora Home
          </a>
        </div>
      </div>
    </div>
  );
}

function App() {
  const path = window.location.pathname;
  const [lang, setLang] = useState(() => localStorage.getItem("revalora_lang") || "en");

  useEffect(() => {
    function onLangEvent(e) {
      const next = e.detail || localStorage.getItem("revalora_lang") || "en";
      setLang(next);
    }
    window.addEventListener("revalora_lang_changed", onLangEvent);
    return () => window.removeEventListener("revalora_lang_changed", onLangEvent);
  }, []);

  useEffect(() => {
    const root = document.getElementById("root");
    if (!root) return;

    let isApplying = false;
    const runTranslation = () => {
      if (isApplying) return;
      isApplying = true;
      observer.disconnect();
      try {
        applyDomLanguage(lang);
      } finally {
        observer.observe(root, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        isApplying = false;
      }
    };

    const observer = new MutationObserver(() => {
      runTranslation();
    });

    runTranslation();

    return () => observer.disconnect();
  }, [lang, path]);

  useEffect(() => {
    syncMaterialsFromBackend();
    syncOrdersFromBackend();
  }, []);

  function handleGlobalLangToggle() {
    const next = lang === "en" ? "si" : "en";
    setLang(next);
    localStorage.setItem("revalora_lang", next);
    window.dispatchEvent(new CustomEvent("revalora_lang_changed", { detail: next }));
  }

  const hasNavbar = path === "/" || path === "/marketplace" || path === "/categories";

  let pageView = <HomePage />;
  if (path === "/marketplace") {
    pageView = <MarketplacePage />;
  } else if (path === "/categories") {
    pageView = <CategoriesPage />;
  } else if (path === "/login") {
    pageView = <AuthPage />;
  } else if (path === "/buyer-profile") {
    pageView = (
      <RoleProtectedRoute requiredRole="buyer" roleLabel="Buyer">
        <BuyerProfile />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-dashboard") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerDashboard />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-profile") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerProfile />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-orders") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerOrders />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-payouts") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerPayouts />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-analytics") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerAnalytics />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-messages") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerMessages />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-reviews") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerReviews />
      </RoleProtectedRoute>
    );
  } else if (path === "/seller-support") {
    pageView = (
      <RoleProtectedRoute requiredRole="seller" roleLabel="Seller">
        <SellerSupport />
      </RoleProtectedRoute>
    );
  } else if (path === "/admin-dashboard") {
    pageView = (
      <RoleProtectedRoute requiredRole="admin" roleLabel="Admin">
        <AdminPanel />
      </RoleProtectedRoute>
    );
  }

  return (
    <>
      <AnimatedBackground />
      {pageView}
      {!hasNavbar && (
        <button
          type="button"
          onClick={handleGlobalLangToggle}
          data-no-i18n="true"
          style={{
            position: "fixed",
            bottom: 18,
            left: 18,
            zIndex: 9999,
            background: "#166534",
            color: "#ffffff",
            border: "1.5px solid #86efac",
            borderRadius: 999,
            padding: "7px 14px",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
          title="Switch Language (English / සිංහල)"
        >
          🌐 {lang === "en" ? "සිංහල" : "English"}
        </button>
      )}
    </>
  );
}

export default App;
