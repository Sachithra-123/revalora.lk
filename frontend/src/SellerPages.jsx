import { useState, useRef, useEffect } from "react";
import "./SellerPages.css";
import SupportCenterView from "./SupportCenterView";
import { api } from "./api";
import {
  getMarketplaceMaterials,
  getSellerMaterials,
  saveMarketplaceMaterials,
  getMarketplaceOrders,
  updateMarketplaceOrderStatus,
  getSellerMessageThreads,
  saveSellerMessageThreads,
  getSellerReviews,
  saveSellerReviews,
  calculateOrderFinancials,
  getSellerPayoutAccount,
  saveSellerPayoutAccount,
  getSellerWithdrawals,
  saveSellerWithdrawal,
  compressImageFile,
  calculateEcoImpact,
  printEcoCertificate,
  printReceiptDocument,
  getCurrentUser,
  scopedKey,
  syncProfileToBackend,
} from "./marketplaceData";

const STATUS_FLOW = ["Pending", "Processing", "Dispatched", "Completed"];

function statusInfo(s) {
  return {
    Pending:    { cls: "badge-pending",    dot: "#d97706" },
    Processing: { cls: "badge-processing", dot: "#2563eb" },
    Dispatched: { cls: "badge-dispatched", dot: "#7c3aed" },
    Completed:  { cls: "badge-completed",  dot: "#16a34a" },
    Cancelled:  { cls: "badge-cancelled",  dot: "#dc2626" },
  }[s] || { cls: "", dot: "#aaa" };
}

const CATS = ["Plastic","Paper & Cardboard","Glass","Metal & Scrap","Wood","Organic","Other"];
const UNITS = ["kg","g","pieces","litres","tonnes","bundles"];

function Sidebar({ active }) {
  const groups = [
    {
      label: "MAIN",
      links: [
        { href: "/seller-dashboard",  icon: "⊞",  label: "Dashboard"      },
        { href: "/seller-orders",     icon: "📋", label: "Orders"         },
        { href: "/seller-payouts",    icon: "💳", label: "Payouts & Wallet" },
        { href: "/seller-analytics",  icon: "📊", label: "Analytics"      },
      ],
    },
    {
      label: "CONNECT",
      links: [
        { href: "/seller-messages",   icon: "💬", label: "Messages"       },
        { href: "/seller-reviews",    icon: "⭐", label: "Reviews"        },
        { href: "/seller-support",    icon: "🎧", label: "Support Center" },
      ],
    },
    {
      label: "ACCOUNT",
      links: [
        { href: "/seller-profile",    icon: "👤", label: "Seller Profile"  },
        { href: "/marketplace",       icon: "🛒", label: "Marketplace"    },
        { href: "/",                  icon: "←",  label: "Back to Home"   },
      ],
    },
  ];
  return (
    <aside className="sl-sidebar">
      <a href="/" className="sl-brand">
        <img src="/revalora-logo.png" alt="Revalora" />
      </a>
      <nav className="sl-nav">
        {groups.map((g) => (
          <div key={g.label} className="sl-nav-group">
            <p className="sl-menu-label">{g.label}</p>
            {g.links.map((l) => (
              <a key={l.href} href={l.href} className={`sl-link${active === l.label ? " sl-link-active" : ""}`}>
                <span className="sl-link-icon">{l.icon}</span>
                {l.label}
              </a>
            ))}
          </div>
        ))}
      </nav>
      <p className="sl-sidebar-foot">⊙ Seller Centre</p>
    </aside>
  );
}

function ImagePicker({ value, onChange, shape = "square", placeholder = "📷", label = "Upload Photo" }) {
  const ref = useRef();
  async function pick(e) {
    const file = e.target.files[0];
    if (!file) return;
    const maxW = shape === "circle" ? 500 : 1280;
    const dataUrl = await compressImageFile(file, maxW, 0.8);
    if (dataUrl) onChange(dataUrl);
  }
  return (
    <div
      className={`img-picker ${shape === "circle" ? "img-picker-circle" : ""}`}
      data-shape={shape}
      onClick={() => ref.current.click()}
    >
      {value
        ? <img src={value} alt="preview" className="img-picker-img" />
        : <span className="img-picker-ph">{placeholder}</span>
      }
      <div className="img-picker-overlay">
        <span>📷</span>
        <small>{label}</small>
      </div>
      <input ref={ref} type="file" accept="image/*" style={{ display: "none" }} onChange={pick} />
    </div>
  );
}

function MaterialModal({ item, onSave, onClose }) {
  const isEdit = !!item;
  const [form, setForm] = useState(
    isEdit
      ? {
          name: item.name,
          category: item.category,
          price: item.price,
          qty: item.qty ?? item.stock,
          minOrder: item.minOrder || 50,
          location: item.location || "Colombo",
          unit: item.unit,
          photo: item.photo || item.image,
          desc: item.desc || "",
        }
      : { name: "", category: "Plastic", price: "", qty: "", minOrder: "50", location: "Colombo", unit: "kg", photo: "", desc: "" }
  );
  const [formErr, setFormErr] = useState("");
  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); setFormErr(""); }
  function save() {
    if (!form.name.trim() || !form.price || form.qty === "") {
      setFormErr("Please fill in Material Name, Price, and Quantity.");
      return;
    }
    const price = Number(form.price), qty = Number(form.qty), minOrder = Math.max(1, Number(form.minOrder) || 1);
    if (price <= 0 || qty < 0) {
      setFormErr("Please enter a valid positive price and quantity.");
      return;
    }
    onSave({ ...form, price, qty, minOrder });
  }

  return (
    <div className="sl-overlay" onClick={onClose}>
      <div className="sl-modal" onClick={(e) => e.stopPropagation()}>

        <div className="sl-modal-hd">
          <h2>{isEdit ? "Edit Material" : "Add New Material"}</h2>
          <button className="sl-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="sl-modal-bd">
          {formErr && (
            <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", color: "#991b1b", padding: "10px 12px", borderRadius: 8, fontSize: 12.5, fontWeight: 600 }}>
              ⚠️ {formErr}
            </div>
          )}

          <div className="mat-photo-row">
            <ImagePicker
              value={form.photo}
              onChange={(v) => set("photo", v)}
              shape="square"
              placeholder="♻"
              label="Upload Image"
            />
            <div className="mat-photo-hint">
              <p>Material Photo</p>
              <small>Click the box to upload an image.<br />Supports JPG, PNG, WEBP. Auto-compressed.</small>
            </div>
          </div>

          <div className="sl-field sl-field-full">
            <label>Material Name *</label>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Recycled PET Bottles" />
          </div>

          <div className="sl-field-row">
            <div className="sl-field">
              <label>Category</label>
              <select value={form.category} onChange={(e) => set("category", e.target.value)}>
                {CATS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="sl-field">
              <label>Unit</label>
              <select value={form.unit} onChange={(e) => set("unit", e.target.value)}>
                {UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="sl-field-row">
            <div className="sl-field">
              <label>Price (Rs.) *</label>
              <input type="number" min="1" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="180" />
            </div>
            <div className="sl-field">
              <label>Quantity *</label>
              <input type="number" min="0" value={form.qty} onChange={(e) => set("qty", e.target.value)} placeholder="250" />
            </div>
          </div>

          <div className="sl-field-row">
            <div className="sl-field">
              <label>Minimum Order (MOQ)</label>
              <input type="number" min="1" value={form.minOrder} onChange={(e) => set("minOrder", e.target.value)} placeholder="50" />
            </div>
            <div className="sl-field">
              <label>Location / District</label>
              <input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Colombo" />
            </div>
          </div>

          <div className="sl-field sl-field-full">
            <label>Description <span className="sl-optional">(optional)</span></label>
            <textarea rows={3} value={form.desc} onChange={(e) => set("desc", e.target.value)} placeholder="Brief description about this material…" />
          </div>
        </div>

        <div className="sl-modal-ft">
          <button className="sl-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="sl-btn-primary" onClick={save}>
            {isEdit ? "Save Changes" : "Add Material"}
          </button>
        </div>
      </div>
    </div>
  );
}

function OrderModal({ order, onUpdate, onClose }) {
  const [status, setStatus] = useState(order.status);
  const idx = STATUS_FLOW.indexOf(status);
  const canAdvance = idx !== -1 && idx < STATUS_FLOW.length - 1;
  const canCancel  = status !== "Cancelled" && status !== "Completed";

  function advance() { const n = STATUS_FLOW[idx + 1]; setStatus(n); onUpdate(order.id, n); }
  function cancel()  { if (window.confirm("Cancel this order?")) { setStatus("Cancelled"); onUpdate(order.id, "Cancelled"); } }

  const { cls } = statusInfo(status);
  const fin = calculateOrderFinancials(order.total);
  const payoutAccount = getSellerPayoutAccount();

  return (
    <div className="sl-overlay" onClick={onClose}>
      <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="sl-modal-hd">
          <div>
            <p className="sl-modal-eyebrow">Order Details &amp; Settlement</p>
            <h2>{order.id}</h2>
          </div>
          <button className="sl-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="sl-modal-bd">

          <div className="ord-status-strip">
            <span className={`sl-badge ${cls}`}>{status}</span>
            <div className="ord-steps">
              {STATUS_FLOW.map((s, i) => (
                <div key={s} className={`ord-step${STATUS_FLOW.indexOf(status) >= i ? " ord-step-on" : ""}`}>
                  <span className="ord-dot" />
                  <small>{s}</small>
                  {i < STATUS_FLOW.length - 1 && <span className="ord-line" />}
                </div>
              ))}
            </div>
          </div>

          <div className="ord-grid">
            <div className="ord-block"><p className="ord-bl">Buyer</p><p className="ord-bv">{order.buyer}</p><p className="ord-bm">{order.contact}</p></div>
            <div className="ord-block"><p className="ord-bl">Material</p><p className="ord-bv">{order.material}</p><p className="ord-bm">{order.qty} {order.unit}</p></div>
            <div className="ord-block"><p className="ord-bl">Gross Paid by Buyer (100%)</p><p className="ord-bv">Rs. {fin.grossTotal.toLocaleString()}</p><p className="ord-bm">Paid Online ({order.method})</p></div>
            <div className="ord-block"><p className="ord-bl">Revalora Website Fee (3%)</p><p className="ord-bv" style={{ color: "#dc2626" }}>- Rs. {fin.platformFee.toLocaleString()}</p><p className="ord-bm">3% Platform Commission</p></div>
            <div className="ord-block ord-full" style={{ background: "#f0fdf4", borderColor: "#86efac" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <p className="ord-bl" style={{ color: "#166534" }}>YOUR NET SELLER PAYOUT (97%)</p>
                  <p className="ord-bv ord-price" style={{ fontSize: 20 }}>Rs. {fin.sellerPayout.toLocaleString()}</p>
                  <p className="ord-bm" style={{ color: "#15803d" }}>
                    {status === "Completed"
                      ? `✓ Released to your Seller Wallet (${payoutAccount.bankName} • ${payoutAccount.accountNumber})`
                      : status === "Cancelled"
                      ? "Order Cancelled — No Payout"
                      : `⏳ Held safely in Revalora Escrow — Automatically releases to ${payoutAccount.bankName} when order is marked Completed`}
                  </p>
                </div>
                <a href="/seller-payouts" className="sl-btn-outline" style={{ textDecoration: "none", fontSize: 12 }}>
                  💳 View Payouts →
                </a>
              </div>
            </div>
            {order.address && <div className="ord-block ord-full"><p className="ord-bl">Delivery Address ({order.deliveryMethod || "Seller Delivery"})</p><p className="ord-bv">{order.address}</p></div>}
            {order.note    && <div className="ord-block ord-full"><p className="ord-bl">Buyer Note</p><p className="ord-bm ord-italic">"{order.note}"</p></div>}
          </div>
        </div>

        <div className="sl-modal-ft">
          {canCancel && <button className="sl-btn-danger" onClick={cancel}>Cancel Order</button>}
          <div style={{ flex: 1 }} />
          <button className="sl-btn-ghost" onClick={onClose}>Close</button>
          {canAdvance && <button className="sl-btn-primary" onClick={advance}>Mark as {STATUS_FLOW[idx + 1]} →</button>}
        </div>
      </div>
    </div>
  );
}

export function SellerDashboard() {
  const [materials, setMaterials] = useState(() => getSellerMaterials());
  const [modal, setModal] = useState(null);

  useEffect(() => {
    const sync = () => setMaterials(getSellerMaterials());
    window.addEventListener("storage", sync);
    window.addEventListener("revalora_materials_updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("revalora_materials_updated", sync);
    };
  }, []);

  function openAdd()       { setModal({ mode: "add" }); }
  function openEdit(item)  { setModal({ mode: "edit", item }); }
  function closeModal()    { setModal(null); }

  function handleSave(data) {
    const u = getCurrentUser() || {};
    let savedSellerName = u.business_name || u.name || "My Business";
    let isVerifiedSeller = false;
    try {
      const prof = JSON.parse(localStorage.getItem(scopedKey("revalora_seller_profile")) || "null");
      if (prof && prof.name) savedSellerName = prof.name;
      if (prof && prof.verificationStatus === "Verified") isVerifiedSeller = true;
    } catch {

    }
    const allMaterials = getMarketplaceMaterials();
    let updatedAll;
    if (modal.mode === "add") {
      const tempId = Date.now();
      const newItem = {
        id: tempId,
        ...data,
        stock: Number(data.qty) || 0,
        qty: Number(data.qty) || 0,
        image: data.photo || "/categories/plastic.jpg",
        photo: data.photo || "/categories/plastic.jpg",
        minOrder: Number(data.minOrder) || Math.min(50, Number(data.qty) || 50),
        location: data.location || u.district || "Colombo",
        sellerId: u.id,
        sellerEmail: u.email,
        createdByCurrentUser: true,
        seller: {
          id: u.id,
          email: u.email,
          name: savedSellerName,
          verified: isVerifiedSeller,
          rating: 0,
          phone: u.phone || "",
        },
        grade: "Standard Quality",
        badge: "New Listing",
        available: true,
        status: "Approved",
      };
      updatedAll = [newItem, ...allMaterials];
      api
        .createMaterial({
          name: newItem.name,
          category: newItem.category,
          price: newItem.price,
          unit: newItem.unit || "kg",
          stock: newItem.stock,
          min_order: newItem.minOrder,
          location: newItem.location,
          grade: newItem.grade,
          image: newItem.image,
          description: newItem.desc || newItem.description || "",
        })
        .then((res) => {
          if (res?.ok && res.data?.data?.id) {
            const dbItem = res.data.data;
            const currentAll = getMarketplaceMaterials().map((item) =>
              item.id === tempId ? { ...item, id: dbItem.id } : item
            );
            saveMarketplaceMaterials(currentAll);
            setMaterials(getSellerMaterials());
          }
        })
        .catch((e) => console.warn("Failed creating material on backend:", e));
    } else {
      const targetId = modal.item.id;
      const nextStock = Number(data.qty) || 0;
      const nextMinOrder = Number(data.minOrder) || modal.item.minOrder || 50;
      const nextLocation = data.location || modal.item.location || "Colombo";
      const nextImage = data.photo || modal.item.image || modal.item.photo;
      updatedAll = allMaterials.map((x) =>
        x.id === targetId
          ? {
              ...x,
              ...data,
              stock: nextStock,
              qty: nextStock,
              minOrder: nextMinOrder,
              location: nextLocation,
              image: nextImage,
              photo: nextImage,
            }
          : x
      );
      if (/^\d+$/.test(String(targetId))) {
        api
          .updateMaterial(targetId, {
            name: data.name || modal.item.name,
            category: data.category || modal.item.category,
            price: data.price ?? modal.item.price,
            unit: data.unit || modal.item.unit || "kg",
            stock: nextStock,
            min_order: nextMinOrder,
            location: nextLocation,
            grade: modal.item.grade || "Standard Quality",
            image: nextImage,
            description: data.desc ?? modal.item.desc ?? modal.item.description ?? "",
          })
          .catch((e) => console.warn("Failed updating material on backend:", e));
      }
    }
    saveMarketplaceMaterials(updatedAll);
    setMaterials(getSellerMaterials());
    closeModal();
  }

  function del(id) {
    if (window.confirm("Delete this listing?")) {
      const allMaterials = getMarketplaceMaterials();
      const updatedAll = allMaterials.filter((x) => x.id !== id);
      saveMarketplaceMaterials(updatedAll);
      setMaterials(getSellerMaterials());
      if (/^\d+$/.test(String(id))) {
        api.deleteMaterial(id).catch((e) => console.warn("Failed deleting material on backend:", e));
      }
    }
  }

  const totalQty = materials.reduce((s, m) => s + (Number(m.qty ?? m.stock) || 0), 0);
  const allOrders = getMarketplaceOrders();
  const netSellerEarnings = allOrders
    .filter((o) => o.status === "Completed")
    .reduce((s, o) => s + calculateOrderFinancials(o.total).sellerPayout, 0);
  const payoutAccount = getSellerPayoutAccount();

  return (
    <div className="sl-layout">
      <Sidebar active="Dashboard" />

      <div className="sl-body">

        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">Dashboard</h1>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="sl-btn-ghost"
              onClick={() => {
                const eco = calculateEcoImpact(allOrders);
                printEcoCertificate({
                  entityName: payoutAccount.accountHolder || (getCurrentUser() || {}).business_name || (getCurrentUser() || {}).name || "Seller",
                  roleLabel: "Verified Circular Raw Material Supplier",
                  totalKg: eco.totalKg,
                  co2SavedKg: eco.co2SavedKg,
                  treesSaved: eco.treesSaved,
                  waterSavedLiters: eco.waterSavedLiters,
                  energySavedKwh: eco.energySavedKwh,
                });
              }}
            >
              📜 Green Supplier Certificate
            </button>
            <a href="/seller-payouts" className="sl-btn-ghost" style={{ textDecoration: "none" }}>
              💳 Payouts &amp; Bank Setup
            </a>
            <button className="sl-btn-primary" onClick={openAdd}>+ Add Material</button>
          </div>
        </div>

        <div className="sl-stats sl-stats-4">
          <div className="sl-stat">
            <p className="sl-stat-lbl">TOTAL LISTINGS</p>
            <p className="sl-stat-num">{materials.length}</p>
            <p className="sl-stat-sub">Active materials</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">TOTAL STOCK</p>
            <p className="sl-stat-num">{totalQty}</p>
            <p className="sl-stat-sub">Combined units</p>
          </div>
          <div className="sl-stat sl-stat-green-bg">
            <p className="sl-stat-lbl">NET SELLER EARNINGS (97%)</p>
            <p className="sl-stat-num sl-stat-sm sl-stat-active">Rs. {netSellerEarnings.toLocaleString()}</p>
            <p className="sl-stat-sub">After 3% Revalora website fee</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">PAYOUT DESTINATION</p>
            <p className="sl-stat-num sl-stat-sm" style={{ fontSize: 16, marginTop: 8 }}>{payoutAccount.bankName || "Not Configured"}</p>
            <p className="sl-stat-sub">{payoutAccount.accountNumber ? `Acct: ${payoutAccount.accountNumber}` : "Set up in Payouts"}</p>
          </div>
        </div>

        <div className="sl-card">
          <div className="sl-card-hd">
            <div>
              <p className="sl-card-title">My Listings</p>
              <p className="sl-card-sub">Manage prices, quantities and availability</p>
            </div>
            <button className="sl-btn-outline" onClick={openAdd}>+ New Listing</button>
          </div>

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
              {materials.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="sl-mat-cell">
                      <div className="sl-mat-thumb">
                        {m.photo
                          ? <img src={m.photo} alt={m.name} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          : <span>♻</span>
                        }
                      </div>
                      <div>
                        <p className="sl-mat-name">{m.name}</p>
                        <p className="sl-mat-cat">{m.category}</p>
                      </div>
                    </div>
                  </td>
                  <td className="sl-td-price">Rs. {m.price.toLocaleString()}</td>
                  <td className="sl-td-qty">{m.qty} <span className="sl-td-unit">{m.unit}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span className={`sl-badge ${m.qty > 0 ? "badge-completed" : "badge-cancelled"}`}>
                        {m.qty > 0 ? "In Stock" : "Out of stock"}
                      </span>
                      {m.status === "Pending" && (
                        <span className="sl-badge badge-pending">⏳ Pending Admin Review</span>
                      )}
                      {m.status === "Rejected" && (
                        <span className="sl-badge badge-cancelled">✕ Rejected by Admin</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="sl-row-actions">
                      <button className="sl-act-edit" onClick={() => openEdit(m)}>Edit</button>
                      <button className="sl-act-del" onClick={() => del(m.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {materials.length === 0 && (
            <div className="sl-empty">
              <span>📦</span>
              <p>No listings yet. Add your first material above.</p>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <MaterialModal
          item={modal.mode === "edit" ? modal.item : null}
          onSave={handleSave}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export function SellerOrders() {
  const [orders, setOrders]     = useState(() => getMarketplaceOrders());
  const [filter, setFilter]     = useState("All");
  const [search, setSearch]     = useState("");
  const [selected, setSelected] = useState(null);

  const TABS = ["All","Pending","Processing","Dispatched","Completed","Cancelled"];

  function updateStatus(id, s) {
    const updated = updateMarketplaceOrderStatus(id, s);
    setOrders(updated);
  }

  const counts = TABS.reduce((a, t) => { a[t] = t === "All" ? orders.length : orders.filter((o) => o.status === t).length; return a; }, {});
  const visible = orders.filter((o) => {
    const fOk  = filter === "All" || o.status === filter;
    const sOk  = !search || [o.buyer, o.id, o.material].some((s) => s.toLowerCase().includes(search.toLowerCase()));
    return fOk && sOk;
  });

  const completedOrders = orders.filter((o) => o.status === "Completed");
  const grossRevenue = completedOrders.reduce((s, o) => s + o.total, 0);
  const totalWebsiteFee = completedOrders.reduce((s, o) => s + calculateOrderFinancials(o.total).platformFee, 0);
  const netSellerRevenue = completedOrders.reduce((s, o) => s + calculateOrderFinancials(o.total).sellerPayout, 0);
  const escrowPending = orders
    .filter((o) => o.status !== "Completed" && o.status !== "Cancelled")
    .reduce((s, o) => s + calculateOrderFinancials(o.total).sellerPayout, 0);

  return (
    <div className="sl-layout">
      <Sidebar active="Orders" />

      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">Orders &amp; Commission Breakdown</h1>
          </div>
          <a href="/seller-payouts" className="sl-btn-primary" style={{ textDecoration: "none" }}>
            💳 Payouts &amp; Withdrawals →
          </a>
        </div>

        <div className="sl-stats sl-stats-4">
          <div className="sl-stat"><p className="sl-stat-lbl">GROSS COMPLETED SALES</p><p className="sl-stat-num sl-stat-sm">Rs. {grossRevenue.toLocaleString()}</p><p className="sl-stat-sub">{counts.Completed} fulfilled orders (100%)</p></div>
          <div className="sl-stat"><p className="sl-stat-lbl">WEBSITE COMMISSION (3%)</p><p className="sl-stat-num sl-stat-sm" style={{ color: "#dc2626" }}>- Rs. {totalWebsiteFee.toLocaleString()}</p><p className="sl-stat-sub">3% Revalora platform fee</p></div>
          <div className="sl-stat sl-stat-green-bg"><p className="sl-stat-lbl">YOUR NET EARNINGS (97%)</p><p className="sl-stat-num sl-stat-sm sl-stat-active">Rs. {netSellerRevenue.toLocaleString()}</p><p className="sl-stat-sub">Released to Seller Wallet</p></div>
          <div className="sl-stat"><p className="sl-stat-lbl">HELD IN ESCROW (97%)</p><p className="sl-stat-num sl-stat-sm sl-stat-warn">Rs. {escrowPending.toLocaleString()}</p><p className="sl-stat-sub">Releases when Completed</p></div>
        </div>

        <div className="sl-card">

          <div className="sl-ord-ctrl">
            <div className="sl-tabs">
              {TABS.map((t) => (
                <button key={t} className={`sl-tab${filter === t ? " sl-tab-on" : ""}`} onClick={() => setFilter(t)}>
                  {t} {counts[t] > 0 && <span className="sl-tab-ct">{counts[t]}</span>}
                </button>
              ))}
            </div>
            <input className="sl-search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <table className="sl-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>BUYER</th>
                <th>MATERIAL</th>
                <th>QTY</th>
                <th>GROSS TOTAL</th>
                <th>WEBSITE FEE (3%)</th>
                <th>YOUR NET (97%)</th>
                <th>ONLINE METHOD</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((o) => {
                const { cls } = statusInfo(o.status);
                const fin = calculateOrderFinancials(o.total);
                return (
                  <tr key={o.id}>
                    <td><span className="sl-ord-id">{o.id}</span></td>
                    <td><p className="sl-buyer-name">{o.buyer}</p><p className="sl-buyer-ct">{o.contact}</p></td>
                    <td>{o.material}</td>
                    <td>{o.qty} {o.unit}</td>
                    <td className="sl-td-price">Rs. {fin.grossTotal.toLocaleString()}</td>
                    <td style={{ color: "#dc2626", fontWeight: 600, whiteSpace: "nowrap" }}>- Rs. {fin.platformFee.toLocaleString()}</td>
                    <td style={{ color: "#166534", fontWeight: 800, whiteSpace: "nowrap" }}>Rs. {fin.sellerPayout.toLocaleString()}</td>
                    <td><span className="sl-method mth-del">💳 {o.method}</span></td>
                    <td><span className={`sl-badge ${cls}`}>{o.status}</span></td>
                    <td><button className="sl-act-view" onClick={() => setSelected(o)}>View →</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 && <div className="sl-empty"><span>📋</span><p>No orders found.</p></div>}
          <p className="sl-tbl-foot">Showing {visible.length} of {orders.length} orders</p>
        </div>
      </div>

      {selected && (
        <OrderModal
          order={orders.find((o) => o.id === selected.id)}
          onUpdate={updateStatus}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

export const DEFAULT_PROFILE = {
  name:     "",
  tagline:  "",
  bio:      "",
  phone:    "",
  email:    "",
  location: "",
  since:    String(new Date().getFullYear()),
  cover:    "",
  avatar:   "",
  businessType: "",
  brNumber: "",
  warehouseAddress: "",
  verificationStatus: "Unverified",
  verificationReason: "",
};

export function VerificationModal({ profile, onSubmit, onClose }) {
  const [form, setForm] = useState({
    businessName: profile.name || "",
    email: profile.email || "",
    phone: profile.phone || "",
    location: profile.location || "",
    businessType: profile.businessType || "Recycler",
    brNumber: profile.brNumber || "",
    warehouseAddress: profile.warehouseAddress || "",
    tagline: profile.tagline || "",
    bio: profile.bio || "",
    avatar: profile.avatar || "",
    cover: profile.cover || "",
    documents: ["Business Registration (BR)", "Owner NIC / ID Proof"],
  });
  const [newDoc, setNewDoc] = useState("");

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  function handleFileAdd(e) {
    const file = e.target.files[0];
    if (!file) return;
    setForm((f) => ({ ...f, documents: [...f.documents, file.name] }));
  }

  function removeDoc(idx) {
    setForm((f) => ({ ...f, documents: f.documents.filter((_, i) => i !== idx) }));
  }

  function handleAddNamedDoc() {
    if (!newDoc.trim()) return;
    setForm((f) => ({ ...f, documents: [...f.documents, newDoc.trim()] }));
    setNewDoc("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.businessName.trim() || !form.brNumber.trim() || !form.phone.trim()) {
      alert("Please provide at least Business Name, BR Number, and Contact Phone.");
      return;
    }
    onSubmit(form);
    onClose();
  }

  return (
    <div className="sl-overlay" onClick={onClose}>
      <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="sl-modal-hd">
          <div>
            <p className="sl-modal-eyebrow">SELLER VERIFICATION APPLICATION</p>
            <h2>Apply for Verified Seller Badge</h2>
          </div>
          <button className="sl-close-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="sl-modal-bd">
            <div style={{ background: "#f0faf3", padding: "12px 16px", borderRadius: 10, border: "1px solid #bdd8c4", fontSize: 12.5, color: "#1e5438", display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 20 }}>🛡️</span>
              <div>
                <strong>Get Verified by Revalora Admins:</strong>
                <p style={{ margin: "2px 0 0", color: "#3d9060", fontSize: 11.5 }}>
                  Submit your business details, warehouse info, and registration documents. Once reviewed by an admin, you'll receive a verified checkmark on your public store.
                </p>
              </div>
            </div>

            <div className="sl-field sl-field-full">
              <label>Business Logo / Profile Photo (Direct Upload)</label>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <ImagePicker
                  value={form.avatar}
                  onChange={(v) => set("avatar", v)}
                  shape="circle"
                  placeholder="🏭"
                  label="Upload Photo"
                />
                <div style={{ fontSize: 12, color: "#6a8a72" }}>
                  <p style={{ margin: "0 0 4px", fontWeight: 600, color: "#0f1f14" }}>Direct Photo Upload</p>
                  <small>Upload your official company logo or profile photo directly from your device (JPG, PNG, WEBP).</small>
                </div>
              </div>
            </div>

            <div className="sl-field-row">
              <div className="sl-field">
                <label>Registered Business Name *</label>
                <input required value={form.businessName} onChange={(e) => set("businessName", e.target.value)} placeholder="e.g. Eco Green Recyclers (Pvt) Ltd" />
              </div>
              <div className="sl-field">
                <label>Business Registration (BR) No. *</label>
                <input required value={form.brNumber} onChange={(e) => set("brNumber", e.target.value)} placeholder="e.g. PV-123456 / W-8921" />
              </div>
            </div>

            <div className="sl-field-row">
              <div className="sl-field">
                <label>Business Type *</label>
                <select value={form.businessType} onChange={(e) => set("businessType", e.target.value)}>
                  <option value="Recycler">Recycler (Processing plant)</option>
                  <option value="Collection Center">Collection Center / Yard</option>
                  <option value="Scrap Dealer">Scrap Dealer</option>
                  <option value="Industrial Supplier">Industrial Waste Supplier</option>
                  <option value="Exporter">Waste Exporter</option>
                  <option value="Individual Collector">Registered Individual Collector</option>
                </select>
              </div>
              <div className="sl-field">
                <label>Operating District / City *</label>
                <input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Kelaniya, Gampaha" />
              </div>
            </div>

            <div className="sl-field sl-field-full">
              <label>Warehouse / Storage Yard Address</label>
              <input value={form.warehouseAddress} onChange={(e) => set("warehouseAddress", e.target.value)} placeholder="Physical address where buyers/couriers pick up materials" />
            </div>

            <div className="sl-field-row">
              <div className="sl-field">
                <label>Official Contact Phone *</label>
                <input required value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+94 77 123 4567" />
              </div>
              <div className="sl-field">
                <label>Official Email</label>
                <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="contact@business.lk" />
              </div>
            </div>

            <div className="sl-field sl-field-full">
              <label>Verification Documents &amp; Certificates</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                {form.documents.map((d, i) => (
                  <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#e8f2ea", color: "#1e5438", padding: "5px 10px", borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                    📄 {d}
                    <button type="button" onClick={() => removeDoc(i)} style={{ border: "none", background: "transparent", color: "#c0392b", cursor: "pointer", fontSize: 13, fontWeight: "bold" }}>×</button>
                  </span>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <label className="sl-btn-outline" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                  📎 Attach File From Device
                  <input type="file" style={{ display: "none" }} onChange={handleFileAdd} />
                </label>
                <div style={{ display: "flex", gap: 6, flex: 1, minWidth: 220 }}>
                  <input
                    placeholder="Or type certificate name (e.g. CEA License)"
                    value={newDoc}
                    onChange={(e) => setNewDoc(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddNamedDoc(); } }}
                  />
                  <button type="button" className="sl-btn-ghost" onClick={handleAddNamedDoc}>+ Add</button>
                </div>
              </div>
            </div>
          </div>

          <div className="sl-modal-ft">
            <button type="button" className="sl-btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="sl-btn-primary">🚀 Submit for Admin Review</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProfileEditModal({ profile, onSave, onClose }) {
  const [form, setForm] = useState({ ...profile });
  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  return (
    <div className="sl-overlay" onClick={onClose}>
      <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="sl-modal-hd">
          <h2>Edit Profile</h2>
          <button className="sl-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="sl-modal-bd">

          <div className="sl-field sl-field-full">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label>Cover Photo</label>
              {form.cover && (
                <button
                  type="button"
                  onClick={() => set("cover", "")}
                  style={{ background: "none", border: "none", color: "#dc2626", fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}
                >
                  Remove Cover
                </button>
              )}
            </div>
            <ImagePicker
              value={form.cover}
              onChange={(v) => set("cover", v)}
              shape="cover"
              placeholder="🏞 Add a cover photo"
              label="Upload Cover"
            />
          </div>

          <div className="prof-edit-top">
            <div className="sl-field" style={{ alignItems: "center" }}>
              <label>Profile Photo</label>
              <ImagePicker
                value={form.avatar}
                onChange={(v) => set("avatar", v)}
                shape="circle"
                placeholder="♻"
                label="Upload Photo"
              />
              {form.avatar && (
                <button
                  type="button"
                  onClick={() => set("avatar", "")}
                  style={{ background: "none", border: "none", color: "#dc2626", fontSize: 11, fontWeight: 600, cursor: "pointer", marginTop: 2 }}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="prof-edit-names" style={{ flex: 1 }}>
              <div className="sl-field sl-field-full">
                <label>Business / Seller Name *</label>
                <input value={form.name} onChange={(e) => set("name", e.target.value)} />
              </div>
              <div className="sl-field sl-field-full">
                <label>Tagline</label>
                <input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
              </div>
            </div>
          </div>

          <div className="sl-field sl-field-full">
            <label>Bio / Description</label>
            <textarea rows={3} value={form.bio} onChange={(e) => set("bio", e.target.value)} />
          </div>

          <div className="sl-field-row">
            <div className="sl-field"><label>Phone</label><input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
            <div className="sl-field"><label>Email</label><input value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
          </div>
          <div className="sl-field-row">
            <div className="sl-field"><label>Location</label><input value={form.location} onChange={(e) => set("location", e.target.value)} /></div>
            <div className="sl-field"><label>Member Since</label><input value={form.since} onChange={(e) => set("since", e.target.value)} /></div>
          </div>
        </div>

        <div className="sl-modal-ft">
          <button className="sl-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="sl-btn-primary" onClick={() => { onSave(form); onClose(); }}>Save Profile</button>
        </div>
      </div>
    </div>
  );
}

function buildSellerDefaults() {
  const u = getCurrentUser() || {};
  return {
    ...DEFAULT_PROFILE,
    name: u.business_name || u.name || "My Business",
    tagline: "",
    bio: "",
    phone: u.phone || "",
    email: u.email || "",
    location: u.district ? `${u.district}, Sri Lanka` : "",
    since: u.created_at ? String(u.created_at).slice(0, 4) : String(new Date().getFullYear()),
    businessType: "",
    brNumber: "",
    warehouseAddress: "",
    avatar: u.avatar || "",
    verificationStatus: "Unverified",
  };
}

export function SellerProfile() {
  const [profile, setProfile] = useState(() => {
    const defaults = buildSellerDefaults();
    try {
      const saved = localStorage.getItem(scopedKey("revalora_seller_profile"));
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return defaults;
    }
  });
  const [editing, setEditing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState(null);

  function saveProfile(updated) {
    setProfile(updated);
    try {
      localStorage.setItem(scopedKey("revalora_seller_profile"), JSON.stringify(updated));
    } catch {}
    syncProfileToBackend(updated);
  }

  function handleVerificationSubmit(appData) {
    const updatedProfile = {
      ...profile,
      name: appData.businessName,
      email: appData.email,
      phone: appData.phone,
      location: appData.location,
      businessType: appData.businessType,
      brNumber: appData.brNumber,
      warehouseAddress: appData.warehouseAddress,
      avatar: appData.avatar || profile.avatar,
      verificationStatus: "Pending",
    };
    saveProfile(updatedProfile);

    try {
      const existingApps = JSON.parse(localStorage.getItem("revalora_seller_applications") || "[]");
      const newApp = {
        id: "SV-" + String(Date.now()).slice(-4),
        userScope: scopedKey("revalora_seller_profile"),
        name: appData.businessName,
        email: appData.email,
        phone: appData.phone,
        businessName: appData.businessName,
        businessType: appData.businessType,
        brNumber: appData.brNumber,
        location: appData.location,
        warehouseAddress: appData.warehouseAddress,
        avatar: appData.avatar || profile.avatar,
        cover: profile.cover,
        bio: profile.bio,
        documents: appData.documents,
        status: "Pending",
        appliedDate: new Date().toISOString().slice(0, 10),
      };
      localStorage.setItem("revalora_seller_applications", JSON.stringify([newApp, ...existingApps]));
    } catch {}

    setNotice("Verification submitted successfully! Our administrators will review your credentials shortly.");
    setTimeout(() => setNotice(null), 6000);
  }

  const isVerified = profile.verificationStatus === "Verified";
  const isPending = profile.verificationStatus === "Pending";
  const isRejected = profile.verificationStatus === "Rejected";

  return (
    <div className="sl-layout">
      <Sidebar active="Seller Profile" />

      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">
              Seller Profile {isVerified && <span title="Verified Seller" style={{ color: "#16a34a", fontSize: 22, verticalAlign: "middle" }}>✓</span>}
            </h1>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {isVerified ? (
              <span className="sl-badge badge-completed" style={{ fontSize: 13, padding: "7px 14px" }}>
                🛡️ Verified Seller
              </span>
            ) : isPending ? (
              <span className="sl-badge badge-processing" style={{ fontSize: 13, padding: "7px 14px" }}>
                ⏳ Verification Under Review
              </span>
            ) : isRejected ? (
              <span className="sl-badge badge-cancelled" style={{ fontSize: 13, padding: "7px 14px" }}>
                ⚠️ Verification Declined
              </span>
            ) : (
              <span className="sl-badge badge-pending" style={{ fontSize: 13, padding: "7px 14px" }}>
                Unverified Account
              </span>
            )}
            <button className="sl-btn-primary" onClick={() => setEditing(true)}>✏ Edit Profile</button>
          </div>
        </div>

        {notice && (
          <div style={{ background: "#e8f2ea", color: "#1e5438", border: "1.5px solid #bdd8c4", padding: "12px 18px", borderRadius: 10, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>✓ {notice}</span>
            <button onClick={() => setNotice(null)} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#1e5438", fontWeight: "bold" }}>✕</button>
          </div>
        )}

        <div className="sl-card" style={{ padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, background: isVerified ? "#f0faf3" : isPending ? "#fffbeb" : "#fafcfa", borderColor: isVerified ? "#bdd8c4" : isPending ? "#fcd34d" : "#dde8dd" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 24 }}>
              {isVerified ? "✅" : isPending ? "⏳" : isRejected ? "❌" : "🛡️"}
            </span>
            <div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#0f1f14" }}>
                Account Verification: {profile.verificationStatus || "Unverified"}
              </p>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6a8a72" }}>
                {isVerified
                  ? "Your business documents are verified by Revalora admins. Buyers see your verified badge."
                  : isPending
                  ? "Your application is submitted and queued for admin review. You'll be notified upon approval."
                  : isRejected
                  ? `Application declined: ${profile.verificationReason || "Incomplete documentation"}. Click button to re-submit.`
                  : "Boost buyer trust by verifying your BR certificate, warehouse location, and business identity."}
              </p>
            </div>
          </div>
          {!isVerified && !isPending && (
            <button className="sl-btn-primary" onClick={() => setVerifying(true)} style={{ padding: "8px 16px", fontSize: 12 }}>
              {isRejected ? "Re-apply Now →" : "Get Verified →"}
            </button>
          )}
        </div>

        <div className="sl-card prof-hero-card">
          <div
            className="prof-cover"
            style={profile.cover ? { backgroundImage: `url(${profile.cover})`, cursor: "pointer" } : { cursor: "pointer" }}
            onClick={() => setEditing(true)}
            title="Click to edit cover photo"
          >
            {!profile.cover && <span className="prof-cover-ph">🏞 Add a cover photo</span>}
          </div>

          <div className="prof-info-row">
            <div
              className="prof-avatar"
              onClick={() => setEditing(true)}
              style={{ cursor: "pointer" }}
              title="Click to edit profile photo"
            >
              {profile.avatar
                ? <img src={profile.avatar} alt="avatar" />
                : <span>♻</span>
              }
            </div>
            <div className="prof-info">
              <h2 className="prof-name">
                {profile.name}
                {isVerified && <span style={{ marginLeft: 8, color: "#16a34a", fontSize: 18 }} title="Verified Seller">✓</span>}
              </h2>
              <p className="prof-tagline">{profile.tagline}</p>
              <div className="prof-meta">
                {profile.location && <span>📍 {profile.location}</span>}
                {profile.phone    && <span>📞 {profile.phone}</span>}
                {profile.email    && <span>✉ {profile.email}</span>}
                {profile.since    && <span>🗓 Since {profile.since}</span>}
                {profile.businessType && <span>🏭 {profile.businessType}</span>}
                {profile.brNumber && <span>📋 BR: {profile.brNumber}</span>}
              </div>
            </div>
          </div>

          {profile.warehouseAddress && (
            <div style={{ padding: "0 24px 14px", fontSize: 12.5, color: "#5a7a62" }}>
              <strong>Warehouse / Yard:</strong> {profile.warehouseAddress}
            </div>
          )}

          {profile.bio && <p className="prof-bio">{profile.bio}</p>}
        </div>

        <div className="sl-card">
          <div className="sl-card-hd">
            <div>
              <p className="sl-card-title">Available Materials</p>
              <p className="sl-card-sub">Publicly visible material listings</p>
            </div>
          </div>
          <div className="prof-mat-grid">
            {getSellerMaterials().map((m) => (
              <div className="prof-mat-card" key={m.id}>
                <div className="prof-mat-img">
                  {m.photo || m.image
                    ? <img src={m.photo || m.image} alt={m.name} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    : <span>♻</span>
                  }
                </div>
                <div className="prof-mat-info">
                  <span className="prof-mat-cat">{m.category}</span>
                  <p className="prof-mat-name">{m.name}</p>
                  <p className="prof-mat-price">Rs. {m.price.toLocaleString()} <small>/ {m.unit}</small></p>
                  <p className="prof-mat-avail">Available: {m.qty ?? m.stock} {m.unit}</p>
                </div>
              </div>
            ))}
          </div>
          {getSellerMaterials().length === 0 && (
            <div className="sl-empty">
              <span>📦</span>
              <p>No materials listed yet.</p>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <ProfileEditModal
          profile={profile}
          onSave={saveProfile}
          onClose={() => setEditing(false)}
        />
      )}

      {verifying && (
        <VerificationModal
          profile={profile}
          onSubmit={handleVerificationSubmit}
          onClose={() => setVerifying(false)}
        />
      )}
    </div>
  );
}

function MiniLineChart({ data, keyY, color = "#1e5438" }) {
  const max = Math.max(...data.map((d) => d[keyY]), 1);
  const W = 420, H = 100, PAD = 12;
  const xs = data.map((_, i) => PAD + (i / Math.max(1, data.length - 1)) * (W - PAD * 2));
  const ys = data.map((d) => H - PAD - ((d[keyY] / max) * (H - PAD * 2)));
  const line = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`).join(" ");
  const area = line + ` L${xs[xs.length - 1]},${H} L${xs[0]},${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="an-chart-svg" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`grad-${keyY}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#grad-${keyY})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {xs.map((x, i) => <circle key={i} cx={x} cy={ys[i]} r="3.5" fill={color} stroke="#fff" strokeWidth="1.5" />)}
    </svg>
  );
}

export function SellerAnalytics() {
  const [period, setPeriod] = useState("6M");
  const [orders] = useState(() => getMarketplaceOrders());
  const [sellerMaterials] = useState(() => getSellerMaterials());
  const [threads] = useState(() => getSellerMessageThreads());

  const totalViews = sellerMaterials.reduce((s, m) => s + (Number(m.views) || 0), 0);
  const totalInquiries = threads.length;
  const convRate = totalViews > 0 ? ((totalInquiries / totalViews) * 100).toFixed(1) : "0.0";
  const chartData = totalViews > 0 || totalInquiries > 0
    ? [{ month: "Current", views: totalViews, inquiries: totalInquiries }]
    : [];
  const topMaterials = sellerMaterials
    .filter((m) => Number(m.views) > 0)
    .sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0))
    .slice(0, 5)
    .map((m) => ({ name: m.name, views: Number(m.views) || 0, color: "#1e5438" }));
  const maxBar = topMaterials.length > 0 ? topMaterials[0].views : 1;
  const hasChartData = chartData.length > 0;
  const estRevenue = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((s, o) => s + (Number(o.total) || 0), 0);

  return (
    <div className="sl-layout">
      <Sidebar active="Analytics" />
      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">Analytics &amp; Insights</h1>
          </div>
          <div className="an-period-tabs">
            {["1M","3M","6M"].map((p) => (
              <button key={p} className={`an-period-tab${period === p ? " an-period-on" : ""}`} onClick={() => setPeriod(p)}>{p}</button>
            ))}
          </div>
        </div>

        <div className="sl-stats sl-stats-4">
          <div className="sl-stat sl-stat-green-bg">
            <p className="sl-stat-lbl">TOTAL VIEWS ({period})</p>
            <p className="sl-stat-num">{totalViews.toLocaleString()}</p>
            <p className="sl-stat-sub">Across your active listings</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">INQUIRIES ({period})</p>
            <p className="sl-stat-num">{totalInquiries.toLocaleString()}</p>
            <p className="sl-stat-sub">Buyer messages received</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">CONVERSION</p>
            <p className="sl-stat-num sl-stat-active">{convRate}%</p>
            <p className="sl-stat-sub">Views → Inquiries</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">EST. REVENUE</p>
            <p className="sl-stat-num sl-stat-sm">Rs. {estRevenue.toLocaleString()}</p>
            <p className="sl-stat-sub">From active &amp; fulfilled orders</p>
          </div>
        </div>

        <div className="an-charts-row">
          <div className="sl-card an-chart-card an-chart-wide">
            <div className="sl-card-hd">
              <div><p className="sl-card-title">Listing Views</p><p className="sl-card-sub">Monthly profile &amp; listing views</p></div>
            </div>
            {hasChartData
              ? <div className="an-chart-wrap"><MiniLineChart data={chartData} keyY="views" color="#1e5438" /><div className="an-x-labels">{chartData.map((d) => <span key={d.month}>{d.month}</span>)}</div></div>
              : <div className="sl-empty"><span>📈</span><p>No view data yet.</p></div>
            }
          </div>
          <div className="sl-card an-chart-card">
            <div className="sl-card-hd">
              <div><p className="sl-card-title">Inquiries</p><p className="sl-card-sub">Buyer contact attempts</p></div>
            </div>
            {hasChartData
              ? <div className="an-chart-wrap"><MiniLineChart data={chartData} keyY="inquiries" color="#3d9060" /><div className="an-x-labels">{chartData.map((d) => <span key={d.month}>{d.month}</span>)}</div></div>
              : <div className="sl-empty"><span>💬</span><p>No inquiry data yet.</p></div>
            }
          </div>
        </div>

        <div className="sl-card">
          <div className="sl-card-hd">
            <div><p className="sl-card-title">Top Performing Materials</p><p className="sl-card-sub">By number of views this period</p></div>
          </div>
          {topMaterials.length > 0
            ? <div className="an-bar-list">{topMaterials.map((m, i) => (<div className="an-bar-row" key={m.name}><span className="an-bar-rank">#{i+1}</span><span className="an-bar-label">{m.name}</span><div className="an-bar-track"><div className="an-bar-fill" style={{ width:`${(m.views/maxBar)*100}%`, background:m.color }} /></div><span className="an-bar-val">{m.views}</span></div>))}</div>
            : <div className="sl-empty"><span>📦</span><p>No material view data yet.</p></div>
          }
        </div>
      </div>
    </div>
  );
}

export function SellerMessages() {
  const [threads, setThreads] = useState(() => getSellerMessageThreads());
  const [active, setActive]   = useState(() => getSellerMessageThreads()[0] || null);
  const [reply, setReply]     = useState("");

  useEffect(() => {
    function syncThreads() {
      const updated = getSellerMessageThreads();
      setThreads(updated);
    }
    window.addEventListener("storage", syncThreads);
    window.addEventListener("revalora_threads_updated", syncThreads);
    return () => {
      window.removeEventListener("storage", syncThreads);
      window.removeEventListener("revalora_threads_updated", syncThreads);
    };
  }, []);

  function sendReply() {
    if (!reply.trim() || !active) return;
    const msg = { from:"seller", text:reply.trim(), time:"Just now" };
    const updated = threads.map((t) =>
      t.id === active.id ? { ...t, thread:[...t.thread, msg], unread:false, time:"Just now" } : t
    );
    setThreads(updated);
    saveSellerMessageThreads(updated);
    setActive((a) => ({ ...a, thread:[...a.thread, msg], unread:false }));
    setReply("");
  }

  function markResolved(id) {
    const updated = threads.map((t) => t.id === id ? { ...t, resolved:true } : t);
    setThreads(updated);
    saveSellerMessageThreads(updated);
    if (active?.id === id) setActive((a) => ({ ...a, resolved:true }));
  }

  function openThread(t) {
    const updated = threads.map((x) => x.id === t.id ? { ...x, unread:false } : x);
    setThreads(updated);
    saveSellerMessageThreads(updated);
    setActive({ ...t, unread:false });
  }

  const unreadCount = threads.filter((t) => t.unread).length;

  return (
    <div className="sl-layout">
      <Sidebar active="Messages" />
      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">Messages {unreadCount > 0 && <span className="msg-unread-badge">{unreadCount}</span>}</h1>
          </div>
        </div>

        <div className="msg-layout sl-card">
          <div className="msg-list">
            <div className="msg-list-hd"><p>Inbox</p><span>{threads.length} conversations</span></div>
            {threads.length === 0
              ? <div className="sl-empty"><span>📭</span><p>No messages yet.</p></div>
              : threads.map((t) => (
                <div key={t.id} className={`msg-thread-item${active?.id===t.id?" msg-thread-active":""}${t.unread?" msg-thread-unread":""}`} onClick={() => openThread(t)}>
                  <div className="msg-avatar">{t.avatar}</div>
                  <div className="msg-thread-info">
                    <div className="msg-thread-top">
                      <span className="msg-thread-name">{t.buyer}</span>
                      <span className="msg-thread-time">{t.time}</span>
                    </div>
                    <span className="msg-thread-material">{t.material}</span>
                    <p className="msg-thread-preview">{t.thread[t.thread.length-1].text}</p>
                  </div>
                  {t.unread && <span className="msg-dot" />}
                </div>
              ))
            }
          </div>

          <div className="msg-pane">
            {active ? (
              <>
                <div className="msg-pane-hd">
                  <div className="msg-avatar msg-avatar-lg">{active.avatar}</div>
                  <div>
                    <p className="msg-pane-name">{active.buyer}</p>
                    <p className="msg-pane-sub">Re: {active.material}</p>
                  </div>
                  {!active.resolved
                    ? <button className="sl-btn-outline msg-resolve-btn" onClick={() => markResolved(active.id)}>✓ Mark Resolved</button>
                    : <span className="sl-badge badge-completed">Resolved</span>
                  }
                </div>
                <div className="msg-messages">
                  {active.thread.map((m, i) => (
                    <div key={i} className={`msg-bubble-row ${m.from==="seller"?"msg-mine":"msg-theirs"}`}>
                      {m.from==="buyer" && <div className="msg-avatar msg-avatar-sm">{active.avatar}</div>}
                      <div className="msg-bubble">
                        <p>{m.text}</p>
                        <span className="msg-time">{m.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
                {!active.resolved && (
                  <div className="msg-reply-bar">
                    <input className="msg-reply-input" placeholder="Type your reply…" value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key==="Enter" && sendReply()} />
                    <button className="sl-btn-primary" onClick={sendReply}>Send →</button>
                  </div>
                )}
              </>
            ) : (
              <div className="sl-empty"><span>💬</span><p>Select a conversation to view messages.</p></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StarRow({ rating, size=14 }) {
  return (
    <span style={{ fontSize:size, lineHeight:1 }}>
      {[1,2,3,4,5].map((s) => <span key={s} style={{ color: s<=rating?"#f59e0b":"#d4e4d4" }}>★</span>)}
    </span>
  );
}

export function SellerReviews() {
  const [reviews, setReviews]     = useState(() => getSellerReviews());
  const [replyDraft, setReplyDraft] = useState({});
  const [openReply, setOpenReply] = useState(null);
  const [filterStar, setFilterStar] = useState(0);

  const avg = reviews.length > 0 ? (reviews.reduce((s,r) => s+r.rating, 0) / reviews.length).toFixed(1) : "0.0";
  const counts = [5,4,3,2,1].map((s) => ({ star:s, count:reviews.filter((r) => r.rating===s).length }));
  const visible = filterStar===0 ? reviews : reviews.filter((r) => r.rating===filterStar);
  const topRated = reviews.length > 0 && Number(avg) >= 4.5;

  function submitReply(id) {
    const text = replyDraft[id]?.trim();
    if (!text) return;
    const updated = reviews.map((r) => r.id===id ? { ...r, reply:text } : r);
    setReviews(updated);
    saveSellerReviews(updated);
    setReplyDraft((d) => ({ ...d, [id]:"" }));
    setOpenReply(null);
  }

  return (
    <div className="sl-layout">
      <Sidebar active="Reviews" />
      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">Reviews &amp; Ratings</h1>
          </div>
          {topRated && <span className="rev-top-badge">🏅 Top Rated Seller</span>}
        </div>

        <div className="sl-card rev-overview-card">
          <div className="rev-overview-left">
            <p className="rev-big-num">{avg}</p>
            <StarRow rating={Math.round(Number(avg))} size={24} />
            <p className="rev-total-count">{reviews.length} reviews</p>
          </div>
          <div className="rev-bar-breakdown">
            {counts.map(({ star, count }) => (
              <div key={star} className={`rev-break-row${filterStar===star?" rev-break-active":""}`} onClick={() => setFilterStar(filterStar===star?0:star)}>
                <span className="rev-break-star">{star}★</span>
                <div className="rev-break-track">
                  <div className="rev-break-fill" style={{ width:reviews.length?`${(count/reviews.length)*100}%`:"0%" }} />
                </div>
                <span className="rev-break-count">{count}</span>
              </div>
            ))}
          </div>
          <div className="rev-overview-right">
            <p className="rev-stat-label">Overall</p>
            <p className="rev-stat-value">{topRated?"Excellent 🌟":"Good"}</p>
            <p className="rev-stat-sub">Based on {reviews.length} verified buyer reviews</p>
          </div>
        </div>

        <div className="sl-tabs" style={{ marginBottom:"-8px" }}>
          <button className={`sl-tab${filterStar===0?" sl-tab-on":""}`} onClick={() => setFilterStar(0)}>All <span className="sl-tab-ct">{reviews.length}</span></button>
          {[5,4,3,2,1].map((s) => (
            <button key={s} className={`sl-tab${filterStar===s?" sl-tab-on":""}`} onClick={() => setFilterStar(filterStar===s?0:s)}>
              {s}★ <span className="sl-tab-ct">{reviews.filter((r) => r.rating===s).length}</span>
            </button>
          ))}
        </div>

        <div className="rev-list">
          {visible.map((r) => (
            <div className="sl-card rev-card" key={r.id}>
              <div className="rev-card-top">
                <div className="msg-avatar">{r.avatar}</div>
                <div className="rev-card-meta">
                  <p className="rev-buyer-name">{r.buyer}</p>
                  <p className="rev-card-sub">{r.material} · {r.date}</p>
                </div>
                <StarRow rating={r.rating} size={17} />
              </div>
              <p className="rev-text">"{r.text}"</p>
              {r.reply && (
                <div className="rev-reply-box">
                  <p className="rev-reply-label">↩ Your Reply</p>
                  <p className="rev-reply-text">{r.reply}</p>
                </div>
              )}
              {!r.reply && openReply!==r.id && (
                <button className="sl-act-edit rev-reply-btn" onClick={() => setOpenReply(r.id)}>↩ Reply to Review</button>
              )}
              {!r.reply && openReply===r.id && (
                <div className="rev-reply-form">
                  <textarea className="rev-reply-input" rows={2} placeholder="Write a professional reply…" value={replyDraft[r.id]||""} onChange={(e) => setReplyDraft((d) => ({ ...d, [r.id]:e.target.value }))} />
                  <div className="rev-reply-actions">
                    <button className="sl-btn-ghost" onClick={() => setOpenReply(null)}>Cancel</button>
                    <button className="sl-btn-primary" onClick={() => submitReply(r.id)}>Post Reply</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const SRI_LANKA_BANKS = [
  "Sampath Bank PLC",
  "Commercial Bank of Ceylon",
  "Bank of Ceylon (BOC)",
  "People's Bank",
  "Hatton National Bank (HNB)",
  "Seylan Bank",
  "Nations Trust Bank (NTB)",
  "DFCC Bank",
  "NDB Bank",
  "Pan Asia Bank",
];

export function SellerPayouts() {
  const [orders, setOrders] = useState(() => getMarketplaceOrders());
  const [payoutAccount, setPayoutAccount] = useState(() => getSellerPayoutAccount());
  const [withdrawals, setWithdrawals] = useState(() => getSellerWithdrawals());
  const [editingAccount, setEditingAccount] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState(() => getSellerPayoutAccount());
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    function syncPayouts() {
      setOrders(getMarketplaceOrders());
      setWithdrawals(getSellerWithdrawals());
      setPayoutAccount(getSellerPayoutAccount());
    }
    window.addEventListener("storage", syncPayouts);
    return () => window.removeEventListener("storage", syncPayouts);
  }, []);

  const completedOrders = orders.filter((o) => o.status === "Completed");
  const activeEscrowOrders = orders.filter((o) => o.status !== "Completed" && o.status !== "Cancelled");

  const totalGrossCompleted = completedOrders.reduce((s, o) => s + calculateOrderFinancials(o.total).grossTotal, 0);
  const totalWebsiteCommission = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((s, o) => s + calculateOrderFinancials(o.total).platformFee, 0);
  const totalReleasedNet = completedOrders.reduce((s, o) => s + calculateOrderFinancials(o.total).sellerPayout, 0);
  const pendingEscrowNet = activeEscrowOrders.reduce((s, o) => s + calculateOrderFinancials(o.total).sellerPayout, 0);

  const nonRejectedWithdrawals = withdrawals.filter((w) => w.status !== "Rejected");
  const totalRequestedOrPaid = nonRejectedWithdrawals.reduce((s, w) => s + (Number(w.amount) || 0), 0);
  const totalPaidByAdmin = withdrawals
    .filter((w) => w.status === "Paid" || w.status === "Transferred")
    .reduce((s, w) => s + (Number(w.amount) || 0), 0);
  const totalPendingAdmin = withdrawals
    .filter((w) => w.status === "Pending Admin" || w.status === "Processing")
    .reduce((s, w) => s + (Number(w.amount) || 0), 0);

  const availableToWithdraw = Math.max(0, totalReleasedNet - totalRequestedOrPaid);

  function showBanner(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  }

  function handleSaveAccount(e) {
    e.preventDefault();
    const saved = saveSellerPayoutAccount(accountForm);
    setPayoutAccount(saved);
    setEditingAccount(false);
    showBanner("Seller payout bank/wallet details saved! Admin will use this account for manual transfers.");
  }

  function handleWithdrawSubmit(e) {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0) {
      alert("Please enter a valid payout request amount.");
      return;
    }
    if (amt > availableToWithdraw) {
      alert(`Requested amount exceeds your available balance (Rs. ${availableToWithdraw.toLocaleString()}).`);
      return;
    }
    let sellerName = (getCurrentUser() || {}).business_name || (getCurrentUser() || {}).name || "My Business";
    try {
      const savedProf = JSON.parse(localStorage.getItem(scopedKey("revalora_seller_profile")) || "{}");
      if (savedProf.name) sellerName = savedProf.name;
    } catch {}

    const newReq = {
      id: "PAYREQ-" + Math.floor(1000 + Math.random() * 9000),
      sellerName,
      date: new Date().toISOString().slice(0, 10),
      paidDate: "",
      amount: amt,
      payoutMethod: payoutAccount.payoutMethod,
      bankName: payoutAccount.bankName,
      branchName: payoutAccount.branchName,
      accountHolder: payoutAccount.accountHolder,
      accountNumber: payoutAccount.accountNumber,
      walletId: payoutAccount.walletId,
      method:
        payoutAccount.payoutMethod === "Bank Transfer (CEFT / SLIPS)"
          ? `${payoutAccount.bankName} (${payoutAccount.accountNumber})`
          : `${payoutAccount.payoutMethod} (${payoutAccount.walletId})`,
      reference: "Awaiting Admin Transfer",
      adminTransferMethod: "",
      sellerNote: withdrawNote.trim() || "Requesting manual payout of 97% net earnings.",
      adminNote: "",
      status: "Pending Admin",
    };
    const updated = saveSellerWithdrawal(newReq);
    setWithdrawals(updated);
    setWithdrawModalOpen(false);
    setWithdrawAmount("");
    setWithdrawNote("");
    showBanner(`Payout Request ${newReq.id} (Rs. ${amt.toLocaleString()}) sent to Revalora Admin for manual transfer!`);
  }

  return (
    <div className="sl-layout">
      <Sidebar active="Payouts & Wallet" />

      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER EARNINGS &amp; ADMIN SETTLEMENT</p>
            <h1 className="sl-title">Payouts &amp; Seller Wallet</h1>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              className="sl-btn-ghost"
              onClick={() => {
                setAccountForm({
                  ...payoutAccount,
                  bankName: payoutAccount.bankName || SRI_LANKA_BANKS[0],
                });
                setEditingAccount(true);
              }}
            >
              ✏️ Edit Payout Account
            </button>
            <button
              className="sl-btn-primary"
              onClick={() => {
                setWithdrawAmount(String(availableToWithdraw || ""));
                setWithdrawNote("");
                setWithdrawModalOpen(true);
              }}
              disabled={availableToWithdraw <= 0}
              style={availableToWithdraw <= 0 ? { opacity: 0.6, cursor: "not-allowed" } : {}}
            >
              📤 Request Payout from Admin (Rs. {availableToWithdraw.toLocaleString()})
            </button>
          </div>
        </div>

        {notice && (
          <div style={{ background: "#e8f2ea", color: "#1e5438", border: "1.5px solid #bdd8c4", padding: "12px 18px", borderRadius: 10, fontSize: 13, fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>✓ {notice}</span>
            <button onClick={() => setNotice(null)} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#1e5438", fontWeight: "bold" }}>✕</button>
          </div>
        )}

        <div className="sl-card" style={{ padding: "18px 22px", background: "linear-gradient(135deg, #f0fdf4 0%, #e8f5ec 100%)", borderColor: "#86efac" }}>
          <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, color: "#166534", textTransform: "uppercase", marginBottom: 12 }}>
            💡 HOW YOU RECEIVE MONEY ON REVALORA (3% WEBSITE FEE &amp; MANUAL ADMIN SETTLEMENT)
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div style={{ background: "#ffffff", padding: "14px 16px", borderRadius: 10, border: "1px solid #bbf7d0" }}>
              <strong style={{ fontSize: 13.5, color: "#0f1f14", display: "block", marginBottom: 4 }}>
                1️⃣ Buyer Pays 100% Online
              </strong>
              <p style={{ fontSize: 12, color: "#4a6a52", lineHeight: 1.5, margin: 0 }}>
                Buyer pays online via Visa, MasterCard, GPay, Sampath Pay, PayPal, or PayHere. Revalora deducts a <strong style={{ color: "#dc2626" }}>3% website commission</strong>.
              </p>
            </div>
            <div style={{ background: "#ffffff", padding: "14px 16px", borderRadius: 10, border: "1px solid #bbf7d0" }}>
              <strong style={{ fontSize: 13.5, color: "#0f1f14", display: "block", marginBottom: 4 }}>
                2️⃣ Seller Requests 97% Payout
              </strong>
              <p style={{ fontSize: 12, color: "#4a6a52", lineHeight: 1.5, margin: 0 }}>
                Once an order is marked <strong>Completed</strong>, your <strong style={{ color: "#166534" }}>97% Net Earnings</strong> unlock. Click <strong>Request Payout from Admin</strong> above.
              </p>
            </div>
            <div style={{ background: "#ffffff", padding: "14px 16px", borderRadius: 10, border: "1px solid #bbf7d0" }}>
              <strong style={{ fontSize: 13.5, color: "#0f1f14", display: "block", marginBottom: 4 }}>
                3️⃣ Admin Manually Pays You
              </strong>
              <p style={{ fontSize: 12, color: "#4a6a52", lineHeight: 1.5, margin: 0 }}>
                Revalora Admin receives your request, manually transfers the funds to your registered Bank / Wallet, and updates your transfer reference ID.
              </p>
            </div>
          </div>
        </div>

        <div className="sl-stats sl-stats-4">
          <div className="sl-stat sl-stat-green-bg">
            <p className="sl-stat-lbl">AVAILABLE TO REQUEST (97%)</p>
            <p className="sl-stat-num sl-stat-sm sl-stat-active">Rs. {availableToWithdraw.toLocaleString()}</p>
            <p className="sl-stat-sub">Ready to request from Admin</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">AWAITING ADMIN PAYOUT</p>
            <p className="sl-stat-num sl-stat-sm sl-stat-warn">Rs. {totalPendingAdmin.toLocaleString()}</p>
            <p className="sl-stat-sub">In Escrow: Rs. {pendingEscrowNet.toLocaleString()}</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">WEBSITE COMMISSION (3%)</p>
            <p className="sl-stat-num sl-stat-sm" style={{ color: "#dc2626" }}>Rs. {totalWebsiteCommission.toLocaleString()}</p>
            <p className="sl-stat-sub">3% Revalora platform fee</p>
          </div>
          <div className="sl-stat">
            <p className="sl-stat-lbl">PAID BY ADMIN TO BANK</p>
            <p className="sl-stat-num sl-stat-sm">Rs. {totalPaidByAdmin.toLocaleString()}</p>
            <p className="sl-stat-sub">Gross completed: Rs. {totalGrossCompleted.toLocaleString()}</p>
          </div>
        </div>

        <div className="sl-card" style={{ padding: "20px 22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span style={{ fontSize: 22 }}>🏦</span>
                <div>
                  <p className="sl-card-title">Registered Seller Payout Destination (Where You Receive Money)</p>
                  <p className="sl-card-sub">Your 97% net earnings are transferred directly to this verified account</p>
                </div>
              </div>
            </div>
            <span className={`sl-badge ${payoutAccount.accountNumber ? "badge-completed" : "badge-pending"}`}>
              {payoutAccount.accountNumber ? "✓ Active Payout Account" : "Not Configured"}
            </span>
          </div>

          <div className="ord-grid" style={{ marginTop: 14 }}>
            <div className="ord-block">
              <p className="ord-bl">Payout Receiving Method</p>
              <p className="ord-bv">{payoutAccount.payoutMethod || "Bank Transfer (CEFT / SLIPS)"}</p>
              <p className="ord-bm">{payoutAccount.settlementSchedule}</p>
            </div>
            <div className="ord-block">
              <p className="ord-bl">Bank / Provider Name</p>
              <p className="ord-bv">{payoutAccount.bankName || "Not set"}</p>
              <p className="ord-bm">Branch: {payoutAccount.branchName || "Not set"}</p>
            </div>
            <div className="ord-block">
              <p className="ord-bl">Account Holder Name</p>
              <p className="ord-bv">{payoutAccount.accountHolder || "Not set"}</p>
            </div>
            <div className="ord-block">
              <p className="ord-bl">Account No. / Wallet ID</p>
              <p className="ord-bv ord-price">{payoutAccount.accountNumber || "Not set"}</p>
              <p className="ord-bm">Linked Mobile: {payoutAccount.walletId || "Not set"}</p>
            </div>
          </div>
        </div>

        <div className="sl-card">
          <div className="sl-card-hd">
            <div>
              <p className="sl-card-title">Transaction &amp; 3% Commission Breakdown</p>
              <p className="sl-card-sub">Every online order automatically deducts 3% website fee and credits 97% to your Seller Wallet</p>
            </div>
          </div>

          <table className="sl-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>BUYER &amp; MATERIAL</th>
                <th>ONLINE PAYMENT</th>
                <th>GROSS PAID (100%)</th>
                <th>WEBSITE FEE (3%)</th>
                <th>YOUR NET PAYOUT (97%)</th>
                <th>SETTLEMENT STATUS</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const fin = calculateOrderFinancials(o.total);
                const isDone = o.status === "Completed";
                const isCancelled = o.status === "Cancelled";
                return (
                  <tr key={o.id}>
                    <td><span className="sl-ord-id">{o.id}</span></td>
                    <td>
                      <p className="sl-buyer-name">{o.material}</p>
                      <p className="sl-buyer-ct">{o.buyer} · {o.qty} {o.unit}</p>
                    </td>
                    <td><span className="sl-method mth-del">💳 {o.method}</span></td>
                    <td className="sl-td-price">Rs. {fin.grossTotal.toLocaleString()}</td>
                    <td style={{ color: "#dc2626", fontWeight: 700, whiteSpace: "nowrap" }}>
                      - Rs. {fin.platformFee.toLocaleString()} <small style={{ color: "#9db5a2" }}>(3%)</small>
                    </td>
                    <td style={{ color: "#166534", fontWeight: 800, fontSize: 14, whiteSpace: "nowrap" }}>
                      Rs. {fin.sellerPayout.toLocaleString()} <small style={{ color: "#3d9060", fontWeight: 600 }}>(97%)</small>
                    </td>
                    <td>
                      {isDone ? (
                        <span className="sl-badge badge-completed">✓ Released to Seller Wallet</span>
                      ) : isCancelled ? (
                        <span className="sl-badge badge-cancelled">Cancelled</span>
                      ) : (
                        <span className="sl-badge badge-pending">⏳ In Escrow ({o.status})</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {orders.length === 0 && (
            <div className="sl-empty">
              <span>📋</span>
              <p>No transactions yet.</p>
            </div>
          )}
        </div>

        <div className="sl-card">
          <div className="sl-card-hd">
            <div>
              <p className="sl-card-title">Payout Requests &amp; Admin Manual Settlement History</p>
              <p className="sl-card-sub">Track your payout requests sent to Revalora Admin and view manual bank transfer references</p>
            </div>
          </div>

          <table className="sl-table">
            <thead>
              <tr>
                <th>REQUEST ID</th>
                <th>REQUESTED DATE</th>
                <th>DESTINATION BANK / WALLET</th>
                <th>ADMIN TRANSFER REF / NOTE</th>
                <th>REQUESTED AMOUNT (97%)</th>
                <th>STATUS</th>
                <th>SLIP</th>
              </tr>
            </thead>
            <tbody>
              {withdrawals.map((w) => {
                const isPaid = w.status === "Paid" || w.status === "Transferred";
                const isProcessing = w.status === "Processing";
                const isRejected = w.status === "Rejected";
                return (
                  <tr key={w.id}>
                    <td><span className="sl-ord-id">{w.id}</span></td>
                    <td>
                      <p className="sl-buyer-name">{w.date}</p>
                      {w.paidDate && <p className="sl-buyer-ct">Paid: {w.paidDate}</p>}
                    </td>
                    <td>
                      <strong>{w.method}</strong>
                      {w.accountHolder && <p className="sl-buyer-ct">{w.accountHolder}</p>}
                    </td>
                    <td>
                      <p style={{ fontWeight: 600, color: isPaid ? "#166534" : "#64748b", fontSize: 12.5 }}>
                        {w.reference || "Awaiting Admin Transfer"}
                      </p>
                      {(w.adminNote || w.sellerNote) && (
                        <p className="sl-buyer-ct">{w.adminNote ? `Admin: ${w.adminNote}` : `Note: ${w.sellerNote}`}</p>
                      )}
                    </td>
                    <td style={{ color: "#166534", fontWeight: 800 }}>Rs. {Number(w.amount).toLocaleString()}</td>
                    <td>
                      {isPaid ? (
                        <span className="sl-badge badge-completed">✓ Paid Manually by Admin</span>
                      ) : isProcessing ? (
                        <span className="sl-badge badge-processing">🔄 Processing by Admin</span>
                      ) : isRejected ? (
                        <span className="sl-badge badge-cancelled">✕ Rejected (Returned)</span>
                      ) : (
                        <span className="sl-badge badge-pending">⏳ Pending Admin Payment</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sl-btn-ghost"
                        style={{ padding: "5px 10px", fontSize: 11.5 }}
                        onClick={() =>
                          printReceiptDocument({
                            title: "Seller Payout Settlement Voucher",
                            subtitle: "Revalora.lk 97% Net Seller Payout Statement",
                            refId: w.id,
                            date: w.paidDate || w.date,
                            status: w.status.toUpperCase(),
                            rows: [
                              { label: "Beneficiary / Account Holder", value: w.accountHolder || payoutAccount.accountHolder },
                              { label: "Destination Bank / Wallet", value: w.method },
                              { label: "Account / Wallet Number", value: w.accountNumber || w.walletId || payoutAccount.accountNumber },
                              { label: "Admin Transfer Reference", value: w.reference || "Awaiting Admin Transfer" },
                              { label: "Requested Date", value: w.date },
                              { label: "Paid / Settled Date", value: w.paidDate || "Pending" },
                              { label: "Admin Settlement Note", value: w.adminNote || w.sellerNote || "97% Net Earnings after 3% Platform Fee" },
                            ],
                            totalLabel: "Net Seller Payout (97%)",
                            totalValue: `Rs. ${Number(w.amount).toLocaleString()}`,
                          })
                        }
                      >
                        🖨️ PDF Slip
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {withdrawals.length === 0 && (
            <div className="sl-empty">
              <span>💸</span>
              <p>No payout requests yet.</p>
            </div>
          )}
        </div>
      </div>

      {editingAccount && (
        <div className="sl-overlay" onClick={() => setEditingAccount(false)}>
          <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">SELLER PAYOUT SETTINGS</p>
                <h2>Configure How You Receive Money</h2>
              </div>
              <button className="sl-close-btn" onClick={() => setEditingAccount(false)}>✕</button>
            </div>

            <form onSubmit={handleSaveAccount}>
              <div className="sl-modal-bd">
                <div style={{ background: "#f0faf3", padding: "12px 16px", borderRadius: 10, border: "1px solid #bdd8c4", fontSize: 12.5, color: "#1e5438" }}>
                  <strong>97% Net Payout Guarantee:</strong> Revalora collects 100% online payment from buyers, deducts a <strong>3% website commission</strong>, and transfers the remaining <strong>97%</strong> directly to the account below.
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Payout Method *</label>
                    <select
                      value={accountForm.payoutMethod}
                      onChange={(e) => setAccountForm({ ...accountForm, payoutMethod: e.target.value })}
                    >
                      <option value="Bank Transfer (CEFT / SLIPS)">Bank Transfer (CEFT / SLIPS)</option>
                      <option value="Sampath Pay / Sampath Vishwa">Sampath Pay / Sampath Vishwa</option>
                      <option value="PayHere Seller Wallet">PayHere Seller Wallet</option>
                    </select>
                  </div>
                  <div className="sl-field">
                    <label>Bank Name *</label>
                    <select
                      value={accountForm.bankName}
                      onChange={(e) => setAccountForm({ ...accountForm, bankName: e.target.value })}
                    >
                      {SRI_LANKA_BANKS.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Branch Name &amp; Code *</label>
                    <input
                      required
                      value={accountForm.branchName}
                      onChange={(e) => setAccountForm({ ...accountForm, branchName: e.target.value })}
                      placeholder="e.g. Kelaniya Branch (048)"
                    />
                  </div>
                  <div className="sl-field">
                    <label>Account Holder Name *</label>
                    <input
                      required
                      value={accountForm.accountHolder}
                      onChange={(e) => setAccountForm({ ...accountForm, accountHolder: e.target.value })}
                      placeholder="e.g. Green Future Materials (Pvt) Ltd"
                    />
                  </div>
                </div>

                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Bank Account Number *</label>
                    <input
                      required
                      value={accountForm.accountNumber}
                      onChange={(e) => setAccountForm({ ...accountForm, accountNumber: e.target.value })}
                      placeholder="e.g. 1048 5920 8841"
                    />
                  </div>
                  <div className="sl-field">
                    <label>SMS Alert / Wallet Mobile *</label>
                    <input
                      required
                      value={accountForm.walletId}
                      onChange={(e) => setAccountForm({ ...accountForm, walletId: e.target.value })}
                      placeholder="+94 77 123 4567"
                    />
                  </div>
                </div>
              </div>

              <div className="sl-modal-ft">
                <button type="button" className="sl-btn-ghost" onClick={() => setEditingAccount(false)}>Cancel</button>
                <button type="submit" className="sl-btn-primary">Save Payout Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {withdrawModalOpen && (
        <div className="sl-overlay" onClick={() => setWithdrawModalOpen(false)}>
          <div className="sl-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">SELLER PAYOUT REQUEST</p>
                <h2>Request Manual Payout from Admin</h2>
              </div>
              <button className="sl-close-btn" onClick={() => setWithdrawModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleWithdrawSubmit}>
              <div className="sl-modal-bd">
                <div style={{ background: "#f0fdf4", padding: "14px 16px", borderRadius: 10, border: "1px solid #86efac" }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
                    Available Net Balance (After 3% Website Fee)
                  </p>
                  <p style={{ fontSize: 24, fontWeight: 800, color: "#15803d", margin: "4px 0" }}>
                    Rs. {availableToWithdraw.toLocaleString()}
                  </p>
                  <small style={{ color: "#4a6a52", fontSize: 12, display: "block" }}>
                    Destination: <strong>{payoutAccount.bankName}</strong> ({payoutAccount.accountNumber})
                  </small>
                  <small style={{ color: "#4a6a52", fontSize: 11.5 }}>
                    Account Holder: {payoutAccount.accountHolder} · {payoutAccount.branchName}
                  </small>
                </div>

                <div className="sl-field sl-field-full">
                  <label>Requested Payout Amount (Rs.) *</label>
                  <input
                    type="number"
                    required
                    min="100"
                    max={availableToWithdraw}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                  />
                </div>

                <div className="sl-field sl-field-full">
                  <label>Note to Admin <span className="sl-optional">(optional)</span></label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Please transfer via CEFT to Sampath Bank Kelaniya account..."
                    value={withdrawNote}
                    onChange={(e) => setWithdrawNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="sl-modal-ft">
                <button type="button" className="sl-btn-ghost" onClick={() => setWithdrawModalOpen(false)}>Cancel</button>
                <button type="submit" className="sl-btn-primary">📤 Send Payout Request to Admin →</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function SellerSupport() {
  return (
    <div className="sl-layout">
      <Sidebar active="Support Center" />
      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">SELLER CENTRE</p>
            <h1 className="sl-title">Support Center &amp; Admin Chat</h1>
          </div>
        </div>
        <SupportCenterView roleLabel="Seller" />
      </div>
    </div>
  );
}
