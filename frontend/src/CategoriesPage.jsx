import { useState, useMemo, useEffect } from "react";
import "./CategoriesPage.css";
import "./MarketplacePage.css";
import Navbar from "./Navbar";
import Footer from "./Footer";
import PromoCarousel from "./PromoCarousel";
import { DETAILED_CATEGORIES, getMarketplaceMaterials } from "./marketplaceData";

export default function CategoriesPage() {
  const [materials, setMaterials] = useState(() =>
    getMarketplaceMaterials().filter((m) => m.status !== "Rejected")
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [previewCategory, setPreviewCategory] = useState(null);

  useEffect(() => {
    function syncCatMaterials() {
      setMaterials(getMarketplaceMaterials().filter((m) => m.status !== "Rejected"));
    }
    window.addEventListener("storage", syncCatMaterials);
    window.addEventListener("revalora_materials_updated", syncCatMaterials);
    return () => {
      window.removeEventListener("storage", syncCatMaterials);
      window.removeEventListener("revalora_materials_updated", syncCatMaterials);
    };
  }, []);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return DETAILED_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return DETAILED_CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.subtypes.some((s) => s.toLowerCase().includes(q)) ||
        c.applications.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  function getCategoryStats(catId) {
    const matching = materials.filter(
      (m) => m.category.toLowerCase() === catId.toLowerCase()
    );
    const count = matching.length;
    const totalStock = matching.reduce((sum, m) => sum + (m.stock || m.qty || 0), 0);
    const minPrice = matching.length > 0 ? Math.min(...matching.map((m) => m.price)) : null;

    return {
      count,
      totalStock,
      minPrice,
      materials: matching,
    };
  }

  const previewMaterials = useMemo(() => {
    if (!previewCategory) return [];
    return materials.filter(
      (m) => m.category.toLowerCase() === previewCategory.id.toLowerCase()
    );
  }, [previewCategory, materials]);

  const totalCategoryStock = useMemo(
    () => materials.filter((m) => m.status !== "Rejected").reduce((s, m) => s + (Number(m.stock ?? m.qty) || 0), 0),
    [materials]
  );

  return (
    <div className="cat-page">
      <Navbar active="categories" />

      <section className="mp-hero-v2">
        <div className="mp-hero-v2-grid">
          <div className="mp-hero-v2-left">
            <span className="mp-eyebrow-pill">
              🍃 CIRCULAR RAW FEEDSTOCKS DIRECTORY
            </span>

            <h1 className="mp-hero-v2-title">
              Material Categories. <span>Close The Loop.</span>
            </h1>

            <p className="mp-hero-v2-sub">
              Explore sorted scrap, post-consumer recyclables, and industrial manufacturing byproducts.
              Select a category to view specifications, live stock, and connect with verified Sri Lankan suppliers.
            </p>

            <div className="mp-metrics-row">
              <div className="mp-metric-box">
                <span className="mp-metric-icon-box">🍃</span>
                <div className="mp-metric-text">
                  <span className="mp-metric-val">{totalCategoryStock.toLocaleString()}+</span>
                  <span className="mp-metric-lbl">UNITS / KG IN STOCK</span>
                </div>
              </div>

              <div className="mp-metric-box">
                <span className="mp-metric-icon-box">📍</span>
                <div className="mp-metric-text">
                  <span className="mp-metric-val">25 Districts</span>
                  <span className="mp-metric-lbl">ISLAND-WIDE PICKUP</span>
                </div>
              </div>

              <div className="mp-metric-box">
                <span className="mp-metric-icon-box">🛡️</span>
                <div className="mp-metric-text">
                  <span className="mp-metric-val">100%</span>
                  <span className="mp-metric-lbl">VERIFIED SELLERS</span>
                </div>
              </div>

              <div className="mp-metric-box">
                <span className="mp-metric-icon-box">🔄</span>
                <div className="mp-metric-text">
                  <span className="mp-metric-val">62+ Tonnes</span>
                  <span className="mp-metric-lbl">CO₂ OFFSET POTENTIAL</span>
                </div>
              </div>
            </div>

            <div className="mp-search-bar-clean">
              <div className="mp-search-input-wrap">
                <span>🔍</span>
                <input
                  type="text"
                  placeholder="Search category, polymer type, metal grade, or application..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}
                    onClick={() => setSearchQuery("")}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="mp-search-divider" />

              <button
                className="cat-hero-search-btn"
                onClick={() => {
                  window.location.href = `/marketplace?search=${encodeURIComponent(searchQuery)}`;
                }}
              >
                Search in Marketplace →
              </button>
            </div>
          </div>

          <div className="mp-hero-v2-right">
            <img
              src="/hero-illustration.png"
              alt="Less Waste More Value"
              className="mp-hero-illustration-img"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        </div>
      </section>

      <main className="cat-main">
        <PromoCarousel
          onSelectCategory={(catName) => setSearchQuery(catName)}
          intervalMs={5000}
        />

        <div className="mp-chips-bar">
          <button
            className={`mp-chip ${searchQuery === "" ? "active" : ""}`}
            onClick={() => setSearchQuery("")}
          >
            <span>▦</span>
            <span>All Categories</span>
            <span className="mp-chip-count">{DETAILED_CATEGORIES.length}</span>
          </button>

          {DETAILED_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              className={`mp-chip ${searchQuery.toLowerCase() === cat.shortName.toLowerCase() ? "active" : ""}`}
              onClick={() => setSearchQuery(cat.shortName)}
            >
              <span>{cat.icon}</span>
              <span>{cat.shortName}</span>
              <span className="mp-chip-count">{getCategoryStats(cat.id).count}</span>
            </button>
          ))}
        </div>

        <div className="cat-header-strip">
          <div>
            <h2>Industrial & Post-Consumer Sectors</h2>
            <p>
              Showing {filteredCategories.length} verified material sectors across Sri Lanka
            </p>
          </div>
          <button
            className="mp-view-all-link"
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: "13px" }}
            onClick={() => {
              window.location.href = "/marketplace";
            }}
          >
            Explore All Materials in Marketplace ({materials.length}) →
          </button>
        </div>

        <div className="cat-grid">
          {filteredCategories.map((cat) => {
            const stats = getCategoryStats(cat.id);

            return (
              <article key={cat.id} className="cat-card">
                <div className="cat-card-img-wrap">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="cat-card-img"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <div className="cat-card-overlay-badge">
                    <span>{cat.icon}</span>
                    <span>{cat.shortName}</span>
                  </div>

                  <div className="cat-card-stock-badge">
                    {stats.totalStock > 0 ? (
                      <span>{stats.totalStock.toLocaleString()} kg available</span>
                    ) : (
                      <span>In Stock Island-wide</span>
                    )}
                  </div>
                </div>

                <div className="cat-card-body">
                  <h3 className="cat-card-title">
                    <span>{cat.name}</span>
                  </h3>
                  <p className="cat-card-tagline">{cat.tagline}</p>

                  <div className="cat-subtypes-wrap">
                    {cat.subtypes.map((sub) => (
                      <span key={sub} className="cat-subtype-chip">
                        {sub}
                      </span>
                    ))}
                  </div>

                  <div className="cat-card-specs">
                    <div className="cat-spec-item">
                      <span className="cat-spec-lbl">Marketplace Listings</span>
                      <span className="cat-spec-val">{stats.count} active offers</span>
                    </div>
                    <div className="cat-spec-item">
                      <span className="cat-spec-lbl">Price Range</span>
                      <span className="cat-spec-val">
                        {stats.minPrice ? `From Rs. ${stats.minPrice}/kg` : cat.priceRange}
                      </span>
                    </div>
                  </div>

                  <div className="cat-card-eco">
                    🌱 <strong>Eco Impact:</strong> {cat.ecoBenefit}
                  </div>

                  <div className="cat-card-actions">
                    <button
                      className="cat-btn-browse"
                      onClick={() => {
                        window.location.href = `/marketplace?category=${encodeURIComponent(cat.id)}`;
                      }}
                    >
                      Browse Materials →
                    </button>
                    <button
                      className="cat-btn-preview"
                      onClick={() => setPreviewCategory(cat)}
                    >
                      Quick Preview ({stats.count})
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      {previewCategory && (
        <div className="mp-modal-overlay" onClick={() => setPreviewCategory(null)}>
          <div className="mp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mp-modal-header">
              <div>
                <h2>
                  {previewCategory.icon} {previewCategory.name} Listings
                </h2>
                <small style={{ color: "#64748b" }}>
                  Active materials ready for instant purchase or quote
                </small>
              </div>
              <button className="mp-close-btn" onClick={() => setPreviewCategory(null)}>
                ✕
              </button>
            </div>

            <div className="mp-modal-body">
              {previewMaterials.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px 20px" }}>
                  <p style={{ color: "#64748b" }}>No listings currently active in this category.</p>
                  <button
                    className="mp-sell-btn"
                    onClick={() => {
                      window.location.href = "/seller-dashboard";
                    }}
                  >
                    List Materials in {previewCategory.shortName}
                  </button>
                </div>
              ) : (
                <div className="cat-preview-list">
                  {previewMaterials.map((m) => (
                    <div key={m.id} className="cat-preview-item">
                      <div className="cat-preview-thumb">
                        <img src={m.image} alt={m.name} />
                      </div>

                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: "2px 0 4px", fontSize: "14px", color: "#0f172a" }}>
                          {m.name}
                        </h4>
                        <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                          📍 {m.location} • Stock: {m.stock} {m.unit}
                        </p>
                        {m.seller?.name && (
                          <button
                            type="button"
                            onClick={() => {
                              window.location.href = `/marketplace?seller=${encodeURIComponent(m.seller.name)}`;
                            }}
                            style={{
                              marginTop: 5,
                              background: "#f0fdf4",
                              border: "1px solid #bbf7d0",
                              color: "#166534",
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "3px 8px",
                              borderRadius: 6,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            🏭 {m.seller.name} (View Profile →)
                          </button>
                        )}
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "15px", fontWeight: "800", color: "#166534" }}>
                          Rs. {m.price} <small style={{ fontSize: "11px", color: "#64748b" }}>/ {m.unit}</small>
                        </div>
                        <button
                          className="mp-btn-order"
                          style={{ marginTop: "6px", padding: "5px 12px", fontSize: "11px" }}
                          onClick={() => {
                            window.location.href = `/marketplace?category=${encodeURIComponent(previewCategory.id)}`;
                          }}
                        >
                          View in Marketplace →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mp-modal-footer">
              <button className="mp-btn-detail" onClick={() => setPreviewCategory(null)}>
                Close
              </button>
              <button
                className="mp-btn-order"
                onClick={() => {
                  window.location.href = `/marketplace?category=${encodeURIComponent(previewCategory.id)}`;
                }}
              >
                Browse All {previewCategory.shortName} ({previewMaterials.length}) →
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
