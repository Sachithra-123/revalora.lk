import { useState, useEffect, useCallback } from "react";
import "./PromoCarousel.css";
import { getMarketplacePromotions } from "./marketplaceData";

export default function PromoCarousel({ onSelectCategory = null, intervalMs = 5000 }) {
  const [promotions, setPromotions] = useState(() => getMarketplacePromotions());
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  const activePromos = promotions.filter((p) => p.status !== "Expired");
  const slides = activePromos.length > 0 ? activePromos : promotions;

  useEffect(() => {
    function syncPromos() {
      setPromotions(getMarketplacePromotions());
    }
    window.addEventListener("storage", syncPromos);
    window.addEventListener("revalora_promos_updated", syncPromos);
    return () => {
      window.removeEventListener("storage", syncPromos);
      window.removeEventListener("revalora_promos_updated", syncPromos);
    };
  }, []);

  const nextSlide = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const timer = setInterval(nextSlide, intervalMs);
    return () => clearInterval(timer);
  }, [isPaused, slides.length, intervalMs, nextSlide]);

  if (!slides || slides.length === 0) return null;

  const safeIndex = activeIndex % slides.length;
  const current = slides[safeIndex];

  function handleActionClick(promo) {
    if (onSelectCategory && promo.link?.includes("category=")) {
      const match = promo.link.match(/category=([^&]+)/);
      if (match) {
        onSelectCategory(decodeURIComponent(match[1]));
        return;
      }
    }
    window.location.href = promo.link || "/marketplace";
  }

  function handleCopyCode(e, code) {
    e.stopPropagation();
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2200);
  }

  return (
    <section
      className={`rv-promo-slider theme-${current.theme || "emerald"} ${current.bannerOnly ? "rv-promo-slider-banner-only" : ""}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      id="marketplace-promotions"
    >
      {slides.length > 1 && (
        <div className="rv-promo-progress-track">
          <div
            key={`${safeIndex}-${isPaused}`}
            className={`rv-promo-progress-bar ${isPaused ? "paused" : ""}`}
            style={{ animationDuration: `${intervalMs}ms` }}
          />
        </div>
      )}

      <div className="rv-promo-orb rv-promo-orb-1" aria-hidden="true" />
      <div className="rv-promo-orb rv-promo-orb-2" aria-hidden="true" />

      {slides.length > 1 && (
        <button
          type="button"
          className="rv-promo-nav-btn rv-promo-prev"
          onClick={prevSlide}
          aria-label="Previous promotion"
          title="Previous offer"
        >
          ‹
        </button>
      )}

      <div className="rv-promo-slides-viewport">
        {slides.map((promo, idx) => {
          const isActive = idx === safeIndex;
          if (promo.bannerOnly) {
            return (
              <div
                key={promo.id || idx}
                className={`rv-promo-slide-item rv-promo-slide-banner-only ${isActive ? "active" : ""}`}
                aria-hidden={!isActive}
                onClick={() => handleActionClick(promo)}
                style={{ cursor: "pointer" }}
              >
                <div className="rv-promo-full-banner-wrap">
                  <img
                    src={promo.image || "/promo-banner-graphic.png"}
                    alt={promo.title || `Promotion Banner ${idx + 1}`}
                    className="rv-promo-full-banner-img"
                  />
                </div>
              </div>
            );
          }
          return (
            <div
              key={promo.id || idx}
              className={`rv-promo-slide-item ${isActive ? "active" : ""}`}
              aria-hidden={!isActive}
            >
              <div className="rv-promo-left">
                <div className="rv-promo-badges-row">
                  <span className="rv-promo-pill-badge">
                    {promo.badge || "🎁 SPECIAL OFFER"}
                  </span>
                  {promo.highlight && (
                    <span className="rv-promo-highlight-tag">
                      ✨ {promo.highlight}
                    </span>
                  )}
                  <span className="rv-promo-counter-pill">
                    Offer {idx + 1} of {slides.length}
                  </span>
                </div>

                <h2 className="rv-promo-heading">{promo.title}</h2>

                <p className="rv-promo-description">
                  {promo.desc ||
                    "National Clean Lanka Circular Initiative: Source certified sorted recyclables directly from verified suppliers with special rebates."}
                </p>

                <div className="rv-promo-cta-row">
                  <button
                    type="button"
                    className="rv-promo-claim-btn"
                    onClick={() => handleActionClick(promo)}
                  >
                    <span>Claim Offer / Explore</span>
                    <span className="rv-promo-btn-arrow">→</span>
                  </button>

                  {promo.couponCode && (
                    <button
                      type="button"
                      className="rv-promo-coupon-box"
                      onClick={(e) => handleCopyCode(e, promo.couponCode)}
                      title="Click to copy promo code"
                    >
                      <span className="rv-coupon-label">CODE:</span>
                      <strong className="rv-coupon-code">{promo.couponCode}</strong>
                      <span className="rv-coupon-copy">
                        {copiedCode === promo.couponCode ? "✓ Copied" : "📋 Copy"}
                      </span>
                    </button>
                  )}

                  {promo.endDate && (
                    <span className="rv-promo-expiry">
                      ⏳ Valid till {promo.endDate}
                    </span>
                  )}
                </div>
              </div>

              <div className="rv-promo-right">
                <div className="rv-promo-img-frame">
                  <img
                    src={promo.image || "/promo-banner-graphic.png"}
                    alt={promo.title}
                    className="rv-promo-banner-img"
                    onError={(e) => {
                      e.currentTarget.src = "/promo-banner-graphic.png";
                    }}
                  />
                  <div className="rv-promo-floating-tag">
                    <span>♻️ 100% Verified Eco Campaign</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <button
          type="button"
          className="rv-promo-nav-btn rv-promo-next"
          onClick={nextSlide}
          aria-label="Next promotion"
          title="Next offer"
        >
          ›
        </button>
      )}

      {slides.length > 1 && (
        <div className="rv-promo-dots-bar">
          {slides.map((p, idx) => (
            <button
              key={p.id || idx}
              type="button"
              className={`rv-promo-dot-pill ${idx === safeIndex ? "active" : ""}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to slide ${idx + 1}: ${p.title}`}
            >
              <span className="rv-dot-indicator" />
              <span className="rv-dot-title">{p.badge?.replace(/^[^\w]+/, "") || `Offer ${idx + 1}`}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
