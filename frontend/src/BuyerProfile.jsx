import { useState, useMemo, useEffect, useRef } from "react";
import "./BuyerProfile.css";
import "./SellerPages.css";
import SupportCenterView from "./SupportCenterView";
import {
  getMarketplaceOrders,
  saveMarketplaceOrder,
  saveMarketplaceOrdersList,
  updateMarketplaceOrderStatus,
  getMarketplaceMaterials,
  getWatchlistIds,
  toggleWatchlistId,
  addSellerReview,
  compressImageFile,
  calculateEcoImpact,
  printEcoCertificate,
  printReceiptDocument,
  getCurrentUser,
  scopedKey,
  isSeededAccount,
  syncProfileToBackend,
} from "./marketplaceData";

function BuyerImagePicker({ value, onChange, shape = "square", placeholder = "📷", label = "Upload Photo" }) {
  const fileInputRef = useRef(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const maxW = shape === "circle" ? 500 : 1280;
    const dataUrl = await compressImageFile(file, maxW, 0.8);
    if (dataUrl) {
      onChange(dataUrl);
    }
  }

  return (
    <div
      className={`img-picker ${shape === "circle" ? "img-picker-circle" : ""}`}
      data-shape={shape}
      onClick={() => fileInputRef.current?.click()}
    >
      {value ? (
        <img src={value} alt="preview" className="img-picker-img" />
      ) : (
        <span className="img-picker-ph">{placeholder}</span>
      )}
      <div className="img-picker-overlay">
        <span>📷</span>
        <small>{label}</small>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="by-hidden-file-input"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </div>
  );
}

const SRI_LANKA_DISTRICTS = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya",
  "Galle", "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar",
  "Vavuniya", "Mullaitivu", "Batticaloa", "Ampara", "Trincomalee",
  "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla",
  "Monaragala", "Ratnapura", "Kegalle"
];

const DEFAULT_BUYER_PROFILE = {
  name: "",
  companyType: "Buyer",
  avatar: "",
  cover: "",
  tagline: "",
  contactPerson: "",
  phone: "",
  mobile: "",
  email: "",
  location: "",
  district: "Colombo",
  warehouseAddress: "",
  brNumber: "",
  tinNumber: "",
  since: String(new Date().getFullYear()),
  buyerRating: 0,
  reviewCount: 0,
  verificationStatus: "Unverified",
  bio: "",
};

const DEFAULT_RFQS = [];

const DEFAULT_DELIVERY_ADDRESSES = [];

function buildBuyerDefaults() {
  const u = getCurrentUser() || {};
  return {
    ...DEFAULT_BUYER_PROFILE,
    name: u.business_name || u.name || "My Company",
    companyType: "Buyer",
    tagline: "",
    contactPerson: u.name || "",
    phone: u.phone || "",
    mobile: u.phone || "",
    email: u.email || "",
    location: u.district || "",
    district: u.district || "Colombo",
    warehouseAddress: "",
    brNumber: "",
    tinNumber: "",
    since: u.created_at ? String(u.created_at).slice(0, 4) : String(new Date().getFullYear()),
    buyerRating: 0,
    reviewCount: 0,
    verificationStatus: "Unverified",
    bio: "",
    avatar: u.avatar || "",
    cover: "",
  };
}

export default function BuyerProfile() {
  const [profile, setProfile] = useState(() => {
    const defaults = buildBuyerDefaults();
    try {
      const saved = localStorage.getItem(scopedKey("revalora_buyer_profile"));
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return defaults;
    }
  });

  const [activeNav, setActiveNav] = useState("Dashboard");
  const [editing, setEditing] = useState(false);
  const [editCover, setEditCover] = useState(profile.cover || "");
  const [editAvatar, setEditAvatar] = useState(profile.avatar || "");
  const [newRfqOpen, setNewRfqOpen] = useState(false);

  useEffect(() => {
    if (editing) {
      setEditCover(profile.cover || "");
      setEditAvatar(profile.avatar || "");
    }
  }, [editing, profile.cover, profile.avatar]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedRfqBids, setSelectedRfqBids] = useState(null);
  const [newAddressOpen, setNewAddressOpen] = useState(false);
  const [reviewOrderModal, setReviewOrderModal] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [notice, setNotice] = useState(null);

  const [orders, setOrders] = useState(() => getMarketplaceOrders());

  const [rfqs, setRfqs] = useState(() => {
    try {
      const saved = localStorage.getItem(scopedKey("revalora_buyer_rfqs"));
      return saved ? JSON.parse(saved) : (isSeededAccount() ? DEFAULT_RFQS : []);
    } catch {
      return isSeededAccount() ? DEFAULT_RFQS : [];
    }
  });

  const [addresses, setAddresses] = useState(() => {
    try {
      const saved = localStorage.getItem(scopedKey("revalora_buyer_addresses"));
      return saved ? JSON.parse(saved) : (isSeededAccount() ? DEFAULT_DELIVERY_ADDRESSES : []);
    } catch {
      return isSeededAccount() ? DEFAULT_DELIVERY_ADDRESSES : [];
    }
  });

  const allMaterials = useMemo(() => getMarketplaceMaterials(), []);
  const [savedItemIds, setSavedItemIds] = useState(() => getWatchlistIds());

  useEffect(() => {
    function syncAll() {
      setOrders(getMarketplaceOrders());
      setSavedItemIds(getWatchlistIds());
    }
    window.addEventListener("storage", syncAll);
    window.addEventListener("revalora_watchlist_updated", syncAll);
    return () => {
      window.removeEventListener("storage", syncAll);
      window.removeEventListener("revalora_watchlist_updated", syncAll);
    };
  }, []);

  function handleRemoveWatchlist(id) {
    const updated = toggleWatchlistId(id);
    setSavedItemIds(updated);
    showNotice("Removed material from your watchlist.");
  }

  function handleAddAddress(e) {
    e.preventDefault();
    const form = e.target;
    const isPrimary = form.isDefault.checked;
    const newAddr = {
      id: "ADDR-" + Date.now(),
      label: form.label.value,
      contact: form.contact.value,
      phone: form.phone.value,
      address: form.address.value,
      city: form.city.value,
      district: form.district.value,
      isDefault: isPrimary,
      gateHours: form.gateHours.value || "Mon-Sat: 8:00 AM - 6:00 PM",
    };
    const updated = isPrimary
      ? [newAddr, ...addresses.map((a) => ({ ...a, isDefault: false }))]
      : [...addresses, newAddr];
    setAddresses(updated);
    try {
      localStorage.setItem(scopedKey("revalora_buyer_addresses"), JSON.stringify(updated));
    } catch {}
    setNewAddressOpen(false);
    showNotice(`Warehouse "${newAddr.label}" added!`);
  }

  function handleSetPrimaryAddress(id) {
    const updated = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    setAddresses(updated);
    try {
      localStorage.setItem(scopedKey("revalora_buyer_addresses"), JSON.stringify(updated));
    } catch {}
    showNotice("Primary delivery warehouse updated!");
  }

  function handleDeleteAddress(id) {
    const updated = addresses.filter((a) => a.id !== id);
    setAddresses(updated);
    try {
      localStorage.setItem(scopedKey("revalora_buyer_addresses"), JSON.stringify(updated));
    } catch {}
    showNotice("Warehouse address removed.");
  }

  function handleAcceptBid(rfq, bid) {
    const updatedRfqs = rfqs.map((r) =>
      r.id === rfq.id ? { ...r, status: "Contract Awarded", expiresIn: "Closed" } : r
    );
    setRfqs(updatedRfqs);
    try {
      localStorage.setItem(scopedKey("revalora_buyer_rfqs"), JSON.stringify(updatedRfqs));
    } catch {}

    const subtotal = rfq.requiredQty * bid.price;
    const newOrd = {
      id: "REV-" + Math.floor(1000 + Math.random() * 9000),
      buyer: profile.name,
      contact: profile.mobile || profile.phone,
      seller: bid.supplier,
      material: rfq.material,
      qty: rfq.requiredQty,
      unit: rfq.unit,
      pricePerUnit: bid.price,
      subtotal,
      deliveryFee: bid.deliveryFee || 0,
      total: subtotal + (bid.deliveryFee || 0),
      method: "Online - PayHere",
      deliveryMethod: "Seller Delivery",
      date: new Date().toISOString().slice(0, 10),
      status: "Processing",
      district: rfq.district,
      address: profile.warehouseAddress,
      note: `Awarded from RFQ #${rfq.id} (${bid.note})`,
    };
    const newOrders = saveMarketplaceOrder(newOrd);
    setOrders(newOrders);
    setSelectedRfqBids(null);
    showNotice(`Accepted quote from ${bid.supplier}! Order #${newOrd.id} created.`);
  }

  function handleSubmitOrderReview(e) {
    e.preventDefault();
    if (!reviewOrderModal) return;
    addSellerReview({
      buyer: profile.name,
      material: reviewOrderModal.material,
      rating: reviewRating,
      text: reviewText.trim() || "Great material quality and timely delivery!",
    });
    const updatedOrders = orders.map((o) =>
      o.id === reviewOrderModal.id ? { ...o, reviewed: true } : o
    );
    saveMarketplaceOrdersList(updatedOrders);
    setOrders(updatedOrders);
    setReviewOrderModal(null);
    setReviewText("");
    setReviewRating(5);
    showNotice("Thank you! Your review has been published to the supplier profile.");
  }

  function showNotice(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4500);
  }

  function saveProfileData(updated) {
    setProfile(updated);
    try {
      localStorage.setItem(scopedKey("revalora_buyer_profile"), JSON.stringify(updated));
    } catch {}
    syncProfileToBackend(updated);
  }

  function handleSaveProfileSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const updated = {
      ...profile,
      cover: editCover,
      avatar: editAvatar,
      name: form.name.value,
      companyType: form.companyType.value,
      contactPerson: form.contactPerson.value,
      phone: form.phone.value,
      mobile: form.mobile.value,
      email: form.email.value,
      location: form.location.value,
      district: form.district.value,
      warehouseAddress: form.warehouseAddress.value,
      brNumber: form.brNumber.value,
      tinNumber: form.tinNumber.value,
      tagline: form.tagline.value,
      bio: form.bio.value,
    };
    saveProfileData(updated);
    setEditing(false);
    showNotice("Buyer profile details successfully updated!");
  }

  function handleCreateRfq(e) {
    e.preventDefault();
    const form = e.target;
    const newRfq = {
      id: "RFQ-" + Math.floor(1000 + Math.random() * 9000),
      material: form.material.value,
      category: form.category.value,
      requiredQty: Number(form.requiredQty.value) || 1000,
      unit: form.unit.value,
      targetPrice: Number(form.targetPrice.value) || 0,
      district: form.district.value,
      status: "Awaiting Supplier Bids",
      postedDate: new Date().toISOString().slice(0, 10),
      expiresIn: "14 days",
      specs: form.specs.value,
    };
    const updated = [newRfq, ...rfqs];
    setRfqs(updated);
    try {
      localStorage.setItem(scopedKey("revalora_buyer_rfqs"), JSON.stringify(updated));
    } catch {}
    setNewRfqOpen(false);
    showNotice(`RFQ #${newRfq.id} posted! Verified suppliers have been notified.`);
  }

  const totalVolumeKg = useMemo(() => {
    return orders.reduce((acc, o) => {
      const q = Number(o.qty) || 0;
      return acc + q;
    }, 0);
  }, [orders]);

  const activeOrdersCount = orders.filter((o) => (o.status || "").toLowerCase() !== "completed").length;

  return (
    <div className="sl-layout">
      <aside className="sl-sidebar">
        <a href="/" className="sl-brand">
          <img
            src="/auth-logo.png"
            alt="Revalora.lk"
            style={{ height: "42px", objectFit: "contain" }}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </a>

        <nav className="sl-nav">
          <div className="sl-nav-group">
            <p className="sl-menu-label">MAIN</p>
            <a
              href="#dashboard"
              className={`sl-link ${activeNav === "Dashboard" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Dashboard");
              }}
            >
              <span className="sl-link-icon">📊</span>
              Dashboard
            </a>
            <a
              href="#orders"
              className={`sl-link ${activeNav === "Orders" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Orders");
              }}
            >
              <span className="sl-link-icon">📋</span>
              Orders
            </a>
            <a
              href="#rfqs"
              className={`sl-link ${activeNav === "RFQs" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("RFQs");
              }}
            >
              <span className="sl-link-icon">💬</span>
              Quotes & RFQs
            </a>
          </div>

          <div className="sl-nav-group">
            <p className="sl-menu-label">CONNECT</p>
            <a
              href="#watchlist"
              className={`sl-link ${activeNav === "Watchlist" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Watchlist");
              }}
            >
              <span className="sl-link-icon">❤️</span>
              Watchlist
            </a>
            <a
              href="#addresses"
              className={`sl-link ${activeNav === "Addresses" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Addresses");
              }}
            >
              <span className="sl-link-icon">📍</span>
              Warehouses
            </a>
            <a
              href="#support"
              className={`sl-link ${activeNav === "Support" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Support");
              }}
            >
              <span className="sl-link-icon">🎧</span>
              Support Center
            </a>
          </div>

          <div className="sl-nav-group">
            <p className="sl-menu-label">ACCOUNT</p>
            <a
              href="#profile"
              className={`sl-link ${activeNav === "Profile" ? "sl-link-active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Profile");
              }}
            >
              <span className="sl-link-icon">👤</span>
              Buyer Profile
            </a>
            <a href="/marketplace" className="sl-link">
              <span className="sl-link-icon">🛒</span>
              Marketplace
            </a>
            <a href="/" className="sl-link">
              <span className="sl-link-icon">←</span>
              Back to Home
            </a>
          </div>
        </nav>

        <p className="sl-sidebar-foot">⊙ Buyer Centre</p>
      </aside>

      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">BUYER CENTRE</p>
            <h1 className="sl-title">
              {activeNav === "Dashboard"
                ? "Dashboard"
                : activeNav === "Orders"
                ? "Orders & Shipments"
                : activeNav === "RFQs"
                ? "Quotes & RFQ Leads"
                : activeNav === "Watchlist"
                ? "Saved Watchlist"
                : activeNav === "Addresses"
                ? "Delivery Warehouses"
                : activeNav === "Support"
                ? "Support Center & Admin Chat"
                : "Buyer Profile"}
            </h1>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <button className="sl-btn-primary" onClick={() => setNewRfqOpen(true)}>
              + Request Quote
            </button>
            <button className="sl-btn-ghost" onClick={() => setEditing(true)}>
              ✏️ Edit Profile
            </button>
          </div>
        </div>

        {notice && (
          <div className="by-notice-banner">
            <span>✓ {notice}</span>
            <button onClick={() => setNotice(null)}>✕</button>
          </div>
        )}

        <div className="sl-stats" style={{ marginBottom: "22px" }}>
          <div className="sl-stat">
            <span className="sl-stat-lbl">TOTAL ORDERS</span>
            <span className="sl-stat-num">{orders.length}</span>
            <span className="sl-stat-sub">
              {activeOrdersCount > 0 ? `${activeOrdersCount} active shipments` : "All orders fulfilled"}
            </span>
          </div>

          <div className="sl-stat">
            <span className="sl-stat-lbl">TOTAL PROCURED (KG)</span>
            <span className="sl-stat-num">{totalVolumeKg.toLocaleString()} kg</span>
            <span className="sl-stat-sub">Combined recyclable units</span>
          </div>

          <div className="sl-stat">
            <span className="sl-stat-lbl">ACCOUNT STATUS</span>
            <span className="sl-stat-num sl-stat-active">Active</span>
            <span className="sl-stat-sub">Verified Enterprise Buyer</span>
          </div>
        </div>

        {(() => {
          const eco = calculateEcoImpact(orders);
          return (
            <div
              className="sl-card"
              style={{
                marginBottom: "22px",
                background: "linear-gradient(125deg, #f0fdf4 0%, #dcfce7 100%)",
                border: "1.5px solid #86efac",
                padding: "18px 22px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
                <div>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#15803d", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    🌿 VERIFIED ENVIRONMENTAL FOOTPRINT & CARBON OFFSET
                  </span>
                  <h3 style={{ margin: "4px 0 6px", fontSize: "17px", color: "#064e3b" }}>
                    Circular Economy Impact — {profile.name}
                  </h3>
                  <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", fontSize: "12.5px", color: "#166534" }}>
                    <span>♻️ <strong>{eco.totalKg.toLocaleString()} kg</strong> Recycled</span>
                    <span>🌍 <strong>{eco.co2SavedKg.toLocaleString()} kg</strong> CO₂ Offset</span>
                    <span>🌲 <strong>{eco.treesSaved.toLocaleString()}</strong> Trees Saved</span>
                    <span>💧 <strong>{eco.waterSavedLiters.toLocaleString()} L</strong> Water Saved</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sl-btn-primary"
                  onClick={() =>
                    printEcoCertificate({
                      entityName: profile.name,
                      roleLabel: "Verified Enterprise Recycling Buyer",
                      totalKg: eco.totalKg,
                      co2SavedKg: eco.co2SavedKg,
                      treesSaved: eco.treesSaved,
                      waterSavedLiters: eco.waterSavedLiters,
                      energySavedKwh: eco.energySavedKwh,
                    })
                  }
                >
                  📜 Download Green Certificate (PDF)
                </button>
              </div>
            </div>
          );
        })()}

        {activeNav === "Dashboard" || activeNav === "Orders" ? (
          <div className="sl-card" style={{ marginBottom: "28px" }}>
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">My Orders & Procurement</p>
                <p className="sl-card-sub">Manage prices, quantities and delivery availability</p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="sl-btn-outline"
                  onClick={() => setNewRfqOpen(true)}
                  style={{ fontSize: "12px", padding: "6px 14px" }}
                >
                  + New Quote Request
                </button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="sl-table">
                <thead>
                  <tr>
                    <th>MATERIAL</th>
                    <th>PRICE</th>
                    <th>QUANTITY</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => {
                    const isAvailable = (ord.status || "").toLowerCase() === "completed";
                    const isDispatched = (ord.status || "").toLowerCase() === "dispatched";

                    return (
                      <tr key={ord.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <div className="by-table-icon-circle">
                              ♻️
                            </div>
                            <div>
                              <strong style={{ fontSize: "13.5px", color: "#0f1f14", display: "block" }}>
                                {ord.material}
                              </strong>
                              <span style={{ fontSize: "11px", color: "#9db5a2" }}>
                                Supplier: {ord.seller || "Verified Seller"} · {ord.district || "Western Province"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <strong style={{ color: "#0f1f14", fontSize: "13.5px" }}>
                            Rs. {ord.pricePerUnit ? ord.pricePerUnit.toLocaleString() : (ord.total / (ord.qty || 1)).toFixed(0)}
                          </strong>
                        </td>

                        <td style={{ color: "#334155", fontSize: "13px" }}>
                          {ord.qty} {ord.unit || "kg"}
                        </td>

                        <td>
                          <span
                            className={`sl-badge ${
                              isAvailable
                                ? "badge-completed"
                                : isDispatched
                                ? "badge-processing"
                                : "badge-pending"
                            }`}
                            style={{ fontSize: "11px", padding: "4px 10px" }}
                          >
                            {isAvailable ? "Delivered" : isDispatched ? "In Transit" : ord.status || "Pending"}
                          </span>
                        </td>

                        <td>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="sl-btn-ghost"
                              style={{ padding: "4px 10px", fontSize: "11.5px" }}
                              onClick={() => setSelectedInvoice(ord)}
                            >
                              Invoice
                            </button>
                            <button
                              type="button"
                              className="sl-btn-ghost"
                              style={{ padding: "4px 10px", fontSize: "11.5px" }}
                              onClick={() =>
                                printReceiptDocument({
                                  title: "Buyer Order & Weighbridge Gate Pass",
                                  subtitle: "Revalora.lk Verified Circular Procurement Slip",
                                  refId: ord.id,
                                  date: ord.date || "2026-11-03",
                                  status: ord.status?.toUpperCase() || "PAID ONLINE",
                                  rows: [
                                    { label: "Buyer Organization", value: profile.name },
                                    { label: "Supplier / Recycler", value: ord.seller || "Verified Seller" },
                                    { label: "Material", value: ord.material },
                                    { label: "Quantity", value: `${ord.qty} ${ord.unit || "kg"}` },
                                    { label: "Payment Method", value: ord.method || "Online Payment" },
                                    { label: "Delivery District", value: ord.district || "Colombo" },
                                  ],
                                  totalLabel: "Total Paid Online",
                                  totalValue: `Rs. ${Number(ord.total || 0).toLocaleString()}`,
                                })
                              }
                            >
                              🖨️ PDF Slip
                            </button>
                            <button
                              type="button"
                              className="sl-btn-ghost"
                              style={{ padding: "4px 10px", fontSize: "11.5px" }}
                              onClick={() => showNotice(`Contacting ${ord.seller || "supplier"} regarding shipment #${ord.id}`)}
                            >
                              Message
                            </button>
                            {(ord.status || "Pending") === "Pending" && (
                              <button
                                type="button"
                                className="sl-act-del"
                                style={{ padding: "4px 10px", fontSize: "11.5px" }}
                                onClick={() => {
                                  const updated = updateMarketplaceOrderStatus(ord.id, "Cancelled");
                                  setOrders(updated);
                                  showNotice(`Order #${ord.id} has been cancelled and stock restored.`);
                                }}
                              >
                                Cancel Order
                              </button>
                            )}
                            {isAvailable && !ord.reviewed && (
                              <button
                                type="button"
                                className="sl-btn-primary"
                                style={{ padding: "4px 10px", fontSize: "11.5px" }}
                                onClick={() => {
                                  setReviewOrderModal(ord);
                                  setReviewRating(5);
                                  setReviewText("");
                                }}
                              >
                                ★ Rate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="5">
                        <div className="sl-empty">
                          <span>📋</span>
                          <p>No orders yet. Explore the Marketplace to place your first order.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {activeNav === "RFQs" && (
          <div className="sl-card" style={{ marginBottom: "28px" }}>
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Request for Quotation (RFQ) Leads</p>
                <p className="sl-card-sub">Active raw material buy inquiries broadcasted to Sri Lankan recyclers</p>
              </div>
              <button className="sl-btn-primary" onClick={() => setNewRfqOpen(true)}>
                + New RFQ
              </button>
            </div>

            <table className="sl-table">
              <thead>
                <tr>
                  <th>RFQ ID & MATERIAL</th>
                  <th>TARGET PRICE</th>
                  <th>REQUIRED QTY</th>
                  <th>DISTRICT</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {rfqs.map((rfq) => (
                  <tr key={rfq.id}>
                    <td>
                      <div>
                        <strong style={{ fontSize: "13.5px", color: "#0f1f14", display: "block" }}>
                          {rfq.material}
                        </strong>
                        <span style={{ fontSize: "11px", color: "#9db5a2" }}>
                          {rfq.id} · {rfq.category} · Posted {rfq.postedDate}
                        </span>
                      </div>
                    </td>
                    <td>
                      <strong>Rs. {rfq.targetPrice} / {rfq.unit}</strong>
                    </td>
                    <td>
                      {rfq.requiredQty.toLocaleString()} {rfq.unit}
                    </td>
                    <td>{rfq.district}</td>
                    <td>
                      <span className="sl-badge badge-processing">
                        {rfq.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sl-btn-ghost"
                        style={{ padding: "4px 10px", fontSize: "11.5px" }}
                        onClick={() => setSelectedRfqBids(rfq)}
                      >
                        View Bids (3) →
                      </button>
                    </td>
                  </tr>
                ))}
                {rfqs.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="sl-empty">
                        <span>💬</span>
                        <p>No quote requests posted yet.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeNav === "Watchlist" && (
          <div className="sl-card" style={{ marginBottom: "28px" }}>
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Saved Materials Watchlist</p>
                <p className="sl-card-sub">Recyclable materials monitored for price changes and incoming inventory</p>
              </div>
              <a href="/marketplace" className="sl-btn-primary">
                + Browse Marketplace
              </a>
            </div>

            <table className="sl-table">
              <thead>
                <tr>
                  <th>SAVED MATERIAL</th>
                  <th>CURRENT PRICE</th>
                  <th>AVAILABLE STOCK</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {allMaterials
                  .filter((m) => savedItemIds.includes(Number(m.id) || m.id))
                  .map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <img
                            src={m.image || m.photo}
                            alt={m.name}
                            style={{ width: "36px", height: "36px", borderRadius: "6px", objectFit: "cover" }}
                          />
                          <div>
                            <strong style={{ fontSize: "13.5px", color: "#0f1f14", display: "block" }}>
                              {m.name}
                            </strong>
                            <span style={{ fontSize: "11px", color: "#9db5a2" }}>{m.category} · 📍 {m.location}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>Rs. {m.price} / {m.unit || "kg"}</strong>
                      </td>
                      <td>
                        {m.stock || m.qty || "In Stock"} {m.unit || "kg"}
                      </td>
                      <td>
                        <span className="sl-badge badge-completed">In Stock</span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <a
                            href={`/marketplace?search=${encodeURIComponent(m.name)}`}
                            className="sl-btn-ghost"
                            style={{ padding: "4px 10px", fontSize: "11.5px", textDecoration: "none" }}
                          >
                            Order →
                          </a>
                          <button
                            type="button"
                            className="sl-act-del"
                            style={{ padding: "4px 8px", fontSize: "11px" }}
                            onClick={() => handleRemoveWatchlist(m.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                {allMaterials.filter((m) => savedItemIds.includes(Number(m.id) || m.id)).length === 0 && (
                  <tr>
                    <td colSpan="5">
                      <div className="sl-empty">
                        <span>❤️</span>
                        <p>No materials saved in your watchlist yet. Click the heart icon on any Marketplace material.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeNav === "Addresses" && (
          <div className="sl-card" style={{ marginBottom: "28px", padding: "20px" }}>
            <div className="sl-card-hd" style={{ padding: "0 0 16px" }}>
              <div>
                <p className="sl-card-title">Delivery Facilities & Receiving Yards</p>
                <p className="sl-card-sub">Registered drop-off locations and warehouse weighbridges</p>
              </div>
              <button className="sl-btn-primary" onClick={() => setNewAddressOpen(true)}>
                + Add Warehouse
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginTop: "14px" }}>
              {addresses.map((a) => (
                <div
                  key={a.id}
                  style={{
                    border: "1.5px solid #dde8dd",
                    borderRadius: "10px",
                    padding: "16px",
                    background: a.isDefault ? "#f0fdf4" : "#ffffff",
                    borderColor: a.isDefault ? "#166534" : "#dde8dd",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "14px", color: "#0f1f14" }}>{a.label}</strong>
                    {a.isDefault && (
                      <span className="sl-badge badge-completed" style={{ fontSize: "10px" }}>Primary</span>
                    )}
                  </div>
                  <p style={{ margin: "0 0 6px", fontSize: "12.5px", color: "#334155" }}>
                    {a.address}, {a.city} ({a.district})
                  </p>
                  <p style={{ margin: "0 0 6px", fontSize: "12px", color: "#64748b" }}>
                    Contact: {a.contact} · {a.phone}
                  </p>
                  <small style={{ color: "#047857", fontSize: "11px", fontWeight: "600", display: "block", marginBottom: "10px" }}>
                    ⏰ {a.gateHours}
                  </small>
                  <div style={{ display: "flex", gap: "8px", borderTop: "1px solid #e2e8f0", paddingTop: "10px" }}>
                    {!a.isDefault && (
                      <button
                        type="button"
                        className="sl-btn-ghost"
                        style={{ padding: "4px 10px", fontSize: "11px" }}
                        onClick={() => handleSetPrimaryAddress(a.id)}
                      >
                        Set as Primary
                      </button>
                    )}
                    <button
                      type="button"
                      className="sl-act-del"
                      style={{ padding: "4px 10px", fontSize: "11px" }}
                      onClick={() => handleDeleteAddress(a.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {addresses.length === 0 && (
              <div className="sl-empty">
                <span>📍</span>
                <p>No delivery warehouses added yet.</p>
              </div>
            )}
          </div>
        )}

        {activeNav === "Profile" && (
          <div className="sl-card prof-hero-card" style={{ marginBottom: "28px" }}>
            <div
              className="prof-cover"
              style={profile.cover ? { backgroundImage: `url(${profile.cover})`, cursor: "pointer" } : { cursor: "pointer" }}
              onClick={() => setEditing(true)}
              title="Click to edit cover photo"
            >
              {!profile.cover && <span className="prof-cover-ph">🏞️ Add a cover photo</span>}
            </div>

            <div className="prof-info-row">
              <div
                className="prof-avatar"
                onClick={() => setEditing(true)}
                style={{ cursor: "pointer" }}
                title="Click to edit profile photo"
              >
                {profile.avatar ? (
                  <img src={profile.avatar} alt="buyer avatar" />
                ) : (
                  <span>👤</span>
                )}
              </div>

              <div className="prof-info">
                <h2 className="prof-name">
                  {profile.name}
                  <span style={{ marginLeft: "8px", color: "#16a34a", fontSize: "18px" }}>✓</span>
                </h2>
                <p className="prof-tagline">{profile.tagline}</p>
                <div className="prof-meta">
                  <span>📍 {profile.location} ({profile.district})</span>
                  <span>🏭 {profile.companyType}</span>
                  <span>📞 {profile.phone}</span>
                  <span>✉️ {profile.email}</span>
                  <span>📋 BR: {profile.brNumber}</span>
                  <span>🗓️ Since {profile.since}</span>
                </div>
              </div>

              <button
                type="button"
                className="sl-btn-primary prof-edit-btn"
                onClick={() => setEditing(true)}
              >
                ✏️ Edit Profile
              </button>
            </div>

            <div style={{ padding: "0 24px 16px", fontSize: "13px", color: "#334155" }}>
              <strong>Main Receiving Yard:</strong> {profile.warehouseAddress}
            </div>

            {profile.bio && <p className="prof-bio">{profile.bio}</p>}
          </div>
        )}

        {activeNav === "Support" && <SupportCenterView roleLabel="Buyer" />}
      </div>

      {newRfqOpen && (
        <div
          className="sl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewRfqOpen(false);
          }}
        >
          <div className="sl-modal sl-modal-wide by-aligned-modal">
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">PROCUREMENT RFQ</p>
                <h2>Request for Quotation</h2>
              </div>
              <button
                type="button"
                className="sl-close-btn"
                onClick={() => setNewRfqOpen(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRfq}>
              <div className="sl-modal-bd">
                <div className="by-form-notice">
                  📢 Broadcast your recyclable raw material specifications to verified suppliers island-wide.
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Material Name</label>
                    <input
                      name="material"
                      placeholder="e.g. Washed PET Flakes Clear"
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>Category</label>
                    <select name="category" required>
                      <option value="Plastic">Plastic</option>
                      <option value="Paper & Cardboard">Paper & Cardboard</option>
                      <option value="Metals">Metals</option>
                      <option value="Glass">Glass</option>
                      <option value="Wood & Timber">Wood & Timber</option>
                      <option value="Textiles">Textiles</option>
                      <option value="E-Waste">E-Waste</option>
                      <option value="Organic">Organic</option>
                    </select>
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Target Quantity</label>
                    <input
                      name="requiredQty"
                      type="number"
                      placeholder="e.g. 20000"
                      min="1"
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>Unit of Measure</label>
                    <select name="unit" required>
                      <option value="kg">kg (Kilograms)</option>
                      <option value="MT">MT (Metric Tons)</option>
                      <option value="bales">bales</option>
                      <option value="pieces">pieces</option>
                    </select>
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Target Budget Price (Rs. / unit)</label>
                    <input
                      name="targetPrice"
                      type="number"
                      placeholder="e.g. 180"
                      min="1"
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>Preferred Delivery District</label>
                    <select name="district" defaultValue="Colombo" required>
                      {SRI_LANKA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="sl-field">
                  <label>Technical Specifications & Quality Requirements</label>
                  <textarea
                    name="specs"
                    rows={3}
                    placeholder="e.g. Moisture level < 1%, flake size 10-12mm, clear washed, delivery timeline..."
                    required
                  />
                </div>
              </div>

              <div className="sl-modal-ft">
                <button
                  type="button"
                  className="sl-btn-ghost"
                  onClick={() => setNewRfqOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="sl-btn-primary">
                  Publish RFQ to Suppliers →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editing && (
        <div
          className="sl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(false);
          }}
        >
          <div className="sl-modal sl-modal-wide by-aligned-modal">
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">BUYER ACCOUNT</p>
                <h2>Edit Buyer Profile</h2>
              </div>
              <button
                type="button"
                className="sl-close-btn"
                onClick={() => setEditing(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfileSubmit}>
              <div className="sl-modal-bd">
                <div className="sl-field sl-field-full">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label>Cover Photo</label>
                    {editCover && (
                      <button
                        type="button"
                        onClick={() => setEditCover("")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#dc2626",
                          fontSize: "11.5px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Remove Cover
                      </button>
                    )}
                  </div>
                  <BuyerImagePicker
                    value={editCover}
                    onChange={setEditCover}
                    shape="cover"
                    placeholder="🏞️ Add a cover photo"
                    label="Upload Cover"
                  />
                </div>

                <div className="prof-edit-top">
                  <div className="sl-field sl-field-avatar">
                    <label>Profile Photo</label>
                    <BuyerImagePicker
                      value={editAvatar}
                      onChange={setEditAvatar}
                      shape="circle"
                      placeholder="👤"
                      label="Upload Photo"
                    />
                    {editAvatar && (
                      <button
                        type="button"
                        onClick={() => setEditAvatar("")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#dc2626",
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                          marginTop: "2px",
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="prof-edit-names" style={{ flex: 1 }}>
                    <div className="sl-field sl-field-full">
                      <label>Company / Buyer Name</label>
                      <input name="name" defaultValue={profile.name} required />
                    </div>
                    <div className="sl-field sl-field-full">
                      <label>Industry / Company Type</label>
                      <input
                        name="companyType"
                        defaultValue={profile.companyType}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Contact Person</label>
                    <input
                      name="contactPerson"
                      defaultValue={profile.contactPerson}
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>Office Phone</label>
                    <input name="phone" defaultValue={profile.phone} required />
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Mobile / Direct Phone</label>
                    <input name="mobile" defaultValue={profile.mobile} required />
                  </div>
                  <div className="sl-field">
                    <label>Official Email Address</label>
                    <input
                      name="email"
                      type="email"
                      defaultValue={profile.email}
                      required
                    />
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Location / City</label>
                    <input
                      name="location"
                      defaultValue={profile.location}
                      required
                    />
                  </div>
                  <div className="sl-field">
                    <label>Business Reg. (BR) Number</label>
                    <input
                      name="brNumber"
                      defaultValue={profile.brNumber}
                      required
                    />
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Tax / VAT Identification (TIN)</label>
                    <input
                      name="tinNumber"
                      defaultValue={profile.tinNumber}
                      placeholder="e.g. VAT-10294819"
                    />
                  </div>
                  <div className="sl-field">
                    <label>District</label>
                    <select
                      name="district"
                      defaultValue={profile.district || "Colombo"}
                      required
                    >
                      {SRI_LANKA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="sl-field">
                  <label>Primary Warehouse / Receiving Yard Address</label>
                  <input
                    name="warehouseAddress"
                    defaultValue={profile.warehouseAddress}
                    required
                  />
                </div>

                <div className="sl-field">
                  <label>Company Tagline / Slogan</label>
                  <input name="tagline" defaultValue={profile.tagline} />
                </div>

                <div className="sl-field">
                  <label>Procurement Requirements & Quality Standards</label>
                  <textarea
                    name="bio"
                    rows={3}
                    defaultValue={profile.bio}
                  />
                </div>
              </div>

              <div className="sl-modal-ft">
                <button
                  type="button"
                  className="sl-btn-ghost"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="sl-btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedInvoice && (
        <div
          className="sl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedInvoice(null);
          }}
        >
          <div className="sl-modal sl-modal-wide by-aligned-modal">
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">ORDER INVOICE</p>
                <h2>Order Receipt #{selectedInvoice.id}</h2>
              </div>
              <button
                type="button"
                className="sl-close-btn"
                onClick={() => setSelectedInvoice(null)}
              >
                ✕
              </button>
            </div>
            <div className="sl-modal-bd">
              <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <p style={{ margin: "0 0 6px" }}><strong>Material:</strong> {selectedInvoice.material}</p>
                <p style={{ margin: "0 0 6px" }}><strong>Quantity:</strong> {selectedInvoice.qty} {selectedInvoice.unit}</p>
                <p style={{ margin: "0 0 6px" }}><strong>Unit Price:</strong> Rs. {selectedInvoice.pricePerUnit}</p>
                <p style={{ margin: "0 0 6px" }}><strong>Online Payment:</strong> {selectedInvoice.method} <span className="sl-badge badge-completed" style={{ marginLeft: "6px", fontSize: "10px" }}>Paid Online</span></p>
                <p style={{ margin: "0 0 6px" }}><strong>Delivery:</strong> {selectedInvoice.deliveryMethod || "Seller Delivery"} ({selectedInvoice.district})</p>
                <p style={{ margin: "0", fontSize: "16px", color: "#166534" }}>
                  <strong>Total Amount Paid: Rs. {(selectedInvoice.total || 0).toLocaleString()}</strong>
                </p>
              </div>
            </div>
            <div className="sl-modal-ft">
              <button
                type="button"
                className="sl-btn-ghost"
                onClick={() => setSelectedInvoice(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="sl-btn-primary"
                onClick={() => window.print()}
              >
                🖨️ Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedRfqBids && (
        <div
          className="sl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRfqBids(null);
          }}
        >
          <div className="sl-modal sl-modal-wide by-aligned-modal">
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">SUPPLIER QUOTATIONS ({selectedRfqBids.id})</p>
                <h2>{selectedRfqBids.material}</h2>
              </div>
              <button type="button" className="sl-close-btn" onClick={() => setSelectedRfqBids(null)}>✕</button>
            </div>
            <div className="sl-modal-bd">
              <div className="by-form-notice">
                Required Volume: <strong>{selectedRfqBids.requiredQty.toLocaleString()} {selectedRfqBids.unit}</strong> · Target Budget: <strong>Rs. {selectedRfqBids.targetPrice}/{selectedRfqBids.unit}</strong>
              </div>
              {[
                {
                  supplier: "EcoPlast Lanka Pvt Ltd",
                  rating: "4.9 ★",
                  price: selectedRfqBids.targetPrice,
                  deliveryFee: 0,
                  leadTime: "Immediate (48 hrs)",
                  note: "CEA Lab certified < 0.5% moisture, free bulk transport included.",
                },
                {
                  supplier: "Kelani Valley Recyclers",
                  rating: "4.8 ★",
                  price: Math.max(10, selectedRfqBids.targetPrice - 4),
                  deliveryFee: 4500,
                  leadTime: "3 - 4 Days",
                  note: "Baled & palletized lot ready for inspection at Biyagama yard.",
                },
                {
                  supplier: "Southern Green Polymers",
                  rating: "4.7 ★",
                  price: selectedRfqBids.targetPrice + 5,
                  deliveryFee: 0,
                  leadTime: "24 Hours Express",
                  note: "Premium Grade-A hot washed batch with full weighbridge ticket.",
                },
              ].map((bid, idx) => (
                <div
                  key={idx}
                  style={{
                    border: "1.5px solid #dde8dd",
                    borderRadius: "10px",
                    padding: "14px 16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "14px",
                    flexWrap: "wrap",
                    background: idx === 0 ? "#f0fdf4" : "#ffffff",
                  }}
                >
                  <div style={{ flex: 1, minWidth: "220px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <strong style={{ fontSize: "14px", color: "#0f1f14" }}>{bid.supplier}</strong>
                      <span className="sl-badge badge-completed">{bid.rating}</span>
                    </div>
                    <p style={{ margin: "4px 0", fontSize: "12px", color: "#475569" }}>{bid.note}</p>
                    <small style={{ color: "#166534", fontWeight: 600 }}>🚚 Lead Time: {bid.leadTime}</small>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "16px", fontWeight: 800, color: "#166534" }}>
                      Rs. {bid.price} <small style={{ fontSize: "11px", color: "#64748b" }}>/ {selectedRfqBids.unit}</small>
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "6px" }}>
                      Total: Rs. {(bid.price * selectedRfqBids.requiredQty + bid.deliveryFee).toLocaleString()}
                    </div>
                    {selectedRfqBids.status !== "Contract Awarded" ? (
                      <button
                        type="button"
                        className="sl-btn-primary"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        onClick={() => handleAcceptBid(selectedRfqBids, bid)}
                      >
                        Accept Quote & Order →
                      </button>
                    ) : (
                      <span className="sl-badge badge-completed">Awarded</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="sl-modal-ft">
              <button type="button" className="sl-btn-ghost" onClick={() => setSelectedRfqBids(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {newAddressOpen && (
        <div
          className="sl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewAddressOpen(false);
          }}
        >
          <div className="sl-modal sl-modal-wide by-aligned-modal">
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">LOGISTICS & RECEIVING</p>
                <h2>Add Delivery Warehouse / Yard</h2>
              </div>
              <button type="button" className="sl-close-btn" onClick={() => setNewAddressOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleAddAddress}>
              <div className="sl-modal-bd">
                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Facility / Yard Label *</label>
                    <input name="label" placeholder="e.g. Kelaniya Processing Plant" required />
                  </div>
                  <div className="sl-field">
                    <label>District *</label>
                    <select name="district" defaultValue="Colombo" required>
                      {SRI_LANKA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Site Contact Person *</label>
                    <input name="contact" placeholder="e.g. Ruwan Jayasuriya" required />
                  </div>
                  <div className="sl-field">
                    <label>Contact Phone *</label>
                    <input name="phone" placeholder="+94 77 123 4567" required />
                  </div>
                </div>
                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>City / Industrial Zone *</label>
                    <input name="city" placeholder="e.g. Biyagama" required />
                  </div>
                  <div className="sl-field">
                    <label>Receiving Gate Hours</label>
                    <input name="gateHours" placeholder="Mon-Sat: 7:00 AM - 6:00 PM (Weighbridge)" />
                  </div>
                </div>
                <div className="sl-field">
                  <label>Full Street / Plot Address *</label>
                  <input name="address" placeholder="Plot 12, Phase 2, Industrial Zone..." required />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#1e293b", cursor: "pointer" }}>
                  <input type="checkbox" name="isDefault" defaultChecked />
                  <span>Set as primary receiving facility for bulk orders</span>
                </label>
              </div>
              <div className="sl-modal-ft">
                <button type="button" className="sl-btn-ghost" onClick={() => setNewAddressOpen(false)}>Cancel</button>
                <button type="submit" className="sl-btn-primary">Save Warehouse →</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reviewOrderModal && (
        <div
          className="sl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewOrderModal(null);
          }}
        >
          <div className="sl-modal by-aligned-modal">
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">SUPPLIER FEEDBACK</p>
                <h2>Rate Order #{reviewOrderModal.id}</h2>
              </div>
              <button type="button" className="sl-close-btn" onClick={() => setReviewOrderModal(null)}>✕</button>
            </div>
            <form onSubmit={handleSubmitOrderReview}>
              <div className="sl-modal-bd">
                <div className="by-form-notice">
                  Material: <strong>{reviewOrderModal.material}</strong> · Supplier: <strong>{reviewOrderModal.seller}</strong>
                </div>
                <div className="sl-field">
                  <label>Quality & Service Rating</label>
                  <div style={{ display: "flex", gap: "8px", padding: "6px 0" }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        style={{
                          fontSize: "26px",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: star <= reviewRating ? "#f59e0b" : "#cbd5e1",
                        }}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sl-field">
                  <label>Your Review Comment *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Share your experience with material purity, moisture accuracy, and delivery..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                  />
                </div>
              </div>
              <div className="sl-modal-ft">
                <button type="button" className="sl-btn-ghost" onClick={() => setReviewOrderModal(null)}>Cancel</button>
                <button type="submit" className="sl-btn-primary">Submit Review →</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
