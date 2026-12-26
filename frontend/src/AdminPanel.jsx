import { useState, useEffect, useRef } from "react";
import "./SellerPages.css";
import "./AdminPanel.css";
import { api } from "./api";
import {
  getMarketplacePromotions,
  saveMarketplacePromotions,
  getMarketplaceMaterials,
  saveMarketplaceMaterials,
  getMarketplaceOrders,
  addMarketplaceNotification,
  getSellerWithdrawals,
  updateSellerWithdrawal,
  calculateOrderFinancials,
  compressImageFile,
  getRegisteredUsers,
  setUserAdminStatus,
  deleteUserAccountByAdmin,
  getAllSupportTickets,
  appendSupportChatReply,
  updateSupportTicketStatus,
  registerAdminBySuperAdmin,
  getCurrentUser,
} from "./marketplaceData";

function DirectImagePicker({ value, onChange, shape = "square", placeholder = "📷", label = "Upload Photo" }) {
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
      style={shape === "banner" ? { width: "100%", height: 120, borderRadius: 10 } : undefined}
      onClick={() => ref.current.click()}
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
      <input ref={ref} type="file" accept="image/*" style={{ display: "none" }} onChange={pick} />
    </div>
  );
}

const STORAGE_KEY = "revalora_admin_settings";
const defaultSettings = {
  platformName: "Revalora.lk",
  commissionRate: 3,
  deliveryFee: 150,
  featuredMaterials: [],
  maintenanceMode: false,
  platformLogo: "",
};
function loadSettings() {
  try {
    return { ...defaultSettings, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return defaultSettings;
  }
}
function saveSettings(s) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {}
}

const fmtDate = (d) => new Date(d).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" });
const money = (n) => `Rs. ${n.toLocaleString()}`;

function badgeCls(s) {
  return {
    Active:          "badge-completed",
    Approved:        "badge-completed",
    Completed:       "badge-completed",
    Paid:            "badge-completed",
    Verified:        "badge-completed",
    Sent:            "badge-completed",
    Scheduled:       "badge-processing",
    Pending:         "badge-pending",
    "Pending Admin": "badge-pending",
    Open:            "badge-processing",
    Investigating:   "badge-processing",
    "In Progress":   "badge-processing",
    Low:             "badge-pending",
    Medium:          "badge-pending",
    Resolved:        "badge-completed",
    Blocked:         "badge-cancelled",
    Rejected:        "badge-cancelled",
    Dismissed:       "badge-cancelled",
    Cancelled:       "badge-cancelled",
    Refunded:        "badge-cancelled",
    Processing:      "badge-processing",
    Delivered:       "badge-completed",
    Dispatched:      "badge-dispatched",
    Expired:         "badge-cancelled",
    Draft:           "badge-pending",
    Closed:          "badge-completed",
    Urgent:          "badge-cancelled",
    High:            "badge-cancelled",
  }[s] || "badge-pending";
}

const initialUsers = [];

const initialComplaints = [];

const initialPayments = [];

const initialSellerApplications = [];

const initialAnnouncements = [];

const initialActivityLogs = [];

const initialSupportTickets = [];

function formatAdminUser(u, idx = 0, statusMap = {}) {
  const emailLower = String(u.email || "").trim().toLowerCase();
  const roleStr = String(u.role || "buyer").toLowerCase();
  const isSuper = emailLower === "admin@revalora.lk" || u.adminRole === "superadmin" || u.isSuperAdmin;
  const displayRole = isSuper ? "Super Admin" : roleStr === "admin" ? "Admin" : roleStr === "seller" ? "Seller" : "Buyer";
  const uid = u.id ? String(u.id) : `USR-${101 + idx}`;
  return {
    id: uid,
    name: u.business_name || u.name || "Registered User",
    email: u.email || "",
    role: displayRole,
    rawRole: roleStr,
    isSuperAdmin: isSuper,
    status: statusMap[emailLower] || statusMap[uid] || u.status || "Active",
    district: u.district || "Colombo",
    phone: u.phone || "",
  };
}

function loadAdminsFromStorage() {
  let statusMap = {};
  try {
    statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
  } catch {}

  const superAdmin = {
    id: "ADM-SUPER",
    name: "Super Admin",
    email: "admin@revalora.lk",
    role: "Super Admin",
    rawRole: "superadmin",
    isSuperAdmin: true,
    status: "Active",
    district: "Colombo",
    phone: "+94 78 523 3869",
    privileges: "Root Control · Add Admins · Delete Users · Full Governance",
  };

  const all = getRegisteredUsers();
  const staffAdmins = all
    .filter((u) => {
      if (!u) return false;
      const em = String(u.email || "").trim().toLowerCase();
      const r = String(u.role || "").toLowerCase();
      if (em === "admin@revalora.lk") return false;
      if (r !== "admin" && u.adminRole !== "admin") return false;
      if (statusMap[em] === "Deleted") return false;
      return true;
    })
    .map((u, idx) => ({
      id: u.id ? String(u.id) : `ADM-${102 + idx}`,
      name: u.name || "Administrator",
      email: u.email,
      role: "Staff Admin",
      rawRole: "admin",
      isSuperAdmin: false,
      status: statusMap[String(u.email).toLowerCase()] || u.status || "Active",
      district: u.district || "Colombo",
      phone: u.phone || "",
      privileges: "Operations · Catalog Approvals · Dispute Resolution · Buyer/Seller Management",
    }));

  return [superAdmin, ...staffAdmins];
}

function loadAdminUsersFromStorage() {
  let statusMap = {};
  try {
    statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
  } catch {}
  return getRegisteredUsers()
    .filter((u) => {
      if (!u) return false;
      const roleStr = String(u.role || "").toLowerCase();
      const emailLower = String(u.email || "").trim().toLowerCase();
      const uid = String(u.id || "");
      if (roleStr === "admin" || emailLower === "admin@revalora.lk") return false;
      if (statusMap[emailLower] === "Deleted" || statusMap[uid] === "Deleted") return false;
      return true;
    })
    .map((u, idx) => formatAdminUser(u, idx, statusMap));
}

function loadAdminMaterials() {
  return getMarketplaceMaterials()
    .filter((m) => m.createdByCurrentUser || Number(m.id) > 112)
    .map((m) => ({
      ...m,
      seller: typeof m.seller === "object" ? m.seller?.name || "Seller" : m.seller || "Seller",
      sellerObj: m.seller,
      priceVal: m.price,
      price: typeof m.price === "number" ? `Rs. ${m.price}` : m.price,
      status: m.status || "Approved",
    }));
}

function AdminSidebar({ active, onPage }) {
  const groups = [
    {
      label: "ADMIN",
      links: [
        { page: "Dashboard", icon: "⊞", label: "Dashboard" },
        { page: "AdminTeam", icon: "🛡️", label: "Admin Management" },
        { page: "Payments", icon: "💳", label: "Seller Payouts" },
        { page: "Users", icon: "👤", label: "Users" },
        { page: "SellerVerification", icon: "✅", label: "Seller Verification" },
        { page: "Materials", icon: "♻", label: "Materials" },
        { page: "Orders", icon: "📋", label: "Orders" },
        { page: "Categories", icon: "📊", label: "Categories" },
      ],
    },
    {
      label: "MANAGEMENT",
      links: [
        { page: "Reports", icon: "🚩", label: "Reports & Complaints" },
        { page: "Announcements", icon: "🔔", label: "Announcements" },
        { page: "Promotions", icon: "🎯", label: "Promotions" },
        { page: "ActivityLog", icon: "📜", label: "Activity Log" },
      ],
    },
    {
      label: "SYSTEM",
      links: [
        { page: "Settings", icon: "⚙", label: "Settings" },
        { page: "Analytics", icon: "📈", label: "Analytics" },
        { page: "Support", icon: "🎧", label: "Support Desk" },
      ],
    },
    {
      label: "NAVIGATION",
      links: [
        { page: "__marketplace", icon: "🛒", label: "Marketplace", href: "/marketplace" },
        { page: "__home", icon: "←", label: "Back to Home", href: "/" },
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
            {g.links.map((l) =>
              l.href ? (
                <a key={l.page} href={l.href} className="sl-link">
                  <span className="sl-link-icon">{l.icon}</span>
                  {l.label}
                </a>
              ) : (
                <button
                  key={l.page}
                  className={`sl-link${active === l.page ? " sl-link-active" : ""}`}
                  style={{ border: "none", background: active === l.page ? undefined : "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit", width: "100%" }}
                  onClick={() => onPage(l.page)}
                  data-page={l.page}
                >
                  <span className="sl-link-icon">{l.icon}</span>
                  {l.label}
                </button>
              )
            )}
          </div>
        ))}
      </nav>
      <p className="sl-sidebar-foot">⊙ Admin Panel</p>
    </aside>
  );
}

export default function AdminPanel() {
  const [page, setPage] = useState("Dashboard");
  const [users, setUsers] = useState(() => loadAdminUsersFromStorage());
  const [products, setProducts] = useState(() => loadAdminMaterials());
  const [orders, setOrders] = useState(() =>
    getMarketplaceOrders().map((o) => ({
      ...o,
      total: typeof o.total === "number" ? `Rs. ${o.total.toLocaleString()}` : o.total,
      method: o.deliveryMethod === "Self-Pickup" ? "Pickup" : "Delivery",
    }))
  );
  const [complaints, setComplaints] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("revalora_complaints") || "[]");
      if (stored && stored.length > 0) return stored;
    } catch {}
    return initialComplaints;
  });
  const [payments, setPayments] = useState(() => {
    const liveOrders = getMarketplaceOrders();
    if (liveOrders && liveOrders.length > 0) {
      return liveOrders.map((o, idx) => {
        const fin = calculateOrderFinancials(o.total);
        return {
          id: o.paymentRef || `PAY-${901 + idx}`,
          orderId: o.id,
          buyer: o.buyer,
          seller: o.seller || "Seller",
          amount: fin.grossTotal,
          commission: fin.platformFee,
          sellerPayout: fin.sellerPayout,
          method: o.method || "Online - Visa",
          status: o.status === "Cancelled" ? "Refunded" : "Completed",
          date: o.date,
        };
      });
    }
    return initialPayments;
  });
  const [sellerApps, setSellerApps] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("revalora_seller_applications") || "[]");
      if (stored && stored.length > 0) {
        return stored;
      }
    } catch {}
    return initialSellerApplications;
  });
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [promotions, setPromotions] = useState(() => getMarketplacePromotions());
  const [activityLogs, setActivityLogs] = useState(initialActivityLogs);
  const [supportTickets, setSupportTickets] = useState(() => getAllSupportTickets());
  const [settings, setSettings] = useState(defaultSettings);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [searchStatus, setSearchStatus] = useState("All");
  const [complaintEdit, setComplaintEdit] = useState(null);
  const [newComplaintForm, setNewComplaintForm] = useState({
    reporter: "",
    reporterRole: "Buyer",
    reported: "",
    category: "Quality",
    reason: "",
    description: "",
  });

  const [openModal, setOpenModal] = useState(null);
  const [supportReply, setSupportReply] = useState(null);
  const [payoutRequests, setPayoutRequests] = useState(() => getSellerWithdrawals());
  const [payoutFilter, setPayoutFilter] = useState("All");
  const [processPayoutModal, setProcessPayoutModal] = useState(null);
  const [payoutToast, setPayoutToast] = useState("");

  const curUser = getCurrentUser();
  const isSuperAdmin = curUser?.email?.toLowerCase() === "admin@revalora.lk" || curUser?.adminRole === "superadmin" || curUser?.isSuperAdmin === true;

  const [adminList, setAdminList] = useState(() => loadAdminsFromStorage());
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [adminForm, setAdminForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    district: "Colombo",
  });
  const [adminFormErr, setAdminFormErr] = useState("");

  useEffect(() => {
    setSettings(loadSettings());

    async function fetchAdminLiveData() {
      let statusMap = {};
      try {
        statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
      } catch {}

      try {
        const resAdmins = await api.getAdminList();
        if (resAdmins.ok && Array.isArray(resAdmins.data?.data)) {
          const backendAdmins = resAdmins.data.data;
          const superAdminObj = {
            id: "ADM-SUPER",
            name: "Super Admin",
            email: "admin@revalora.lk",
            role: "Super Admin",
            rawRole: "superadmin",
            isSuperAdmin: true,
            status: "Active",
            district: "Colombo",
            phone: "+94 78 523 3869",
            privileges: "Root Control · Add Admins · Delete Users · Full Governance",
          };
          const staff = backendAdmins
            .filter((a) => String(a.email || "").toLowerCase() !== "admin@revalora.lk")
            .map((a, idx) => ({
              id: a.id ? String(a.id) : `ADM-${102 + idx}`,
              name: a.name || "Administrator",
              email: a.email,
              role: "Staff Admin",
              rawRole: "admin",
              isSuperAdmin: false,
              status: a.status || "Active",
              district: a.district || "Colombo",
              phone: a.phone || "",
              privileges: "Operations · Catalog Approvals · Dispute Resolution · Buyer/Seller Management",
            }));
          setAdminList([superAdminObj, ...staff]);
        }
      } catch {}

      try {
        const res = await api.getAdminUsers();
        if (res.ok && Array.isArray(res.data?.data)) {
          const backendUsers = res.data.data;
          const localUsers = getRegisteredUsers().filter(
            (u) => u && String(u.role || "").toLowerCase() !== "admin" && String(u.email || "").toLowerCase() !== "admin@revalora.lk"
          );
          const seenEmails = new Set();
          const mergedRaw = [];
          backendUsers.forEach((u) => {
            const em = String(u.email || "").trim().toLowerCase();
            const uid = String(u.id || "");
            if (statusMap[em] === "Deleted" || statusMap[uid] === "Deleted") return;
            if (em && !seenEmails.has(em)) {
              seenEmails.add(em);
              mergedRaw.push(u);
            }
          });
          localUsers.forEach((u) => {
            const em = String(u.email || "").trim().toLowerCase();
            const uid = String(u.id || "");
            if (statusMap[em] === "Deleted" || statusMap[uid] === "Deleted") return;
            if (em && !seenEmails.has(em)) {
              seenEmails.add(em);
              mergedRaw.push(u);
            }
          });
          setUsers(mergedRaw.map((u, idx) => formatAdminUser(u, idx, statusMap)));
        } else {
          setUsers(loadAdminUsersFromStorage());
        }
      } catch {
        setUsers(loadAdminUsersFromStorage());
      }
    }

    fetchAdminLiveData();

    const syncAll = () => {
      setPayoutRequests(getSellerWithdrawals());
      setProducts(loadAdminMaterials());
      setAdminList(loadAdminsFromStorage());
      setUsers(loadAdminUsersFromStorage());
      const latestTickets = getAllSupportTickets();
      setSupportTickets(latestTickets);
      setSupportReply((prev) => {
        if (!prev) return null;
        const match = latestTickets.find((t) => t.id === prev.id);
        return match ? { ...match, text: prev.text || "" } : prev;
      });
      const liveOrders = getMarketplaceOrders();
      setOrders(
        liveOrders.map((o) => ({
          ...o,
          total: typeof o.total === "number" ? `Rs. ${o.total.toLocaleString()}` : o.total,
          method: o.deliveryMethod === "Self-Pickup" ? "Pickup" : "Delivery",
        }))
      );
      setPayments(
        liveOrders.map((o, idx) => {
          const fin = calculateOrderFinancials(o.total);
          return {
            id: o.paymentRef || `PAY-${901 + idx}`,
            orderId: o.id,
            buyer: o.buyer,
            seller: o.seller || "Seller",
            amount: fin.grossTotal,
            commission: fin.platformFee,
            sellerPayout: fin.sellerPayout,
            method: o.method || "Online - Visa",
            status: o.status === "Cancelled" ? "Refunded" : "Completed",
            date: o.date,
          };
        })
      );
      fetchAdminLiveData();
    };
    window.addEventListener("storage", syncAll);
    window.addEventListener("revalora_support_updated", syncAll);
    return () => {
      window.removeEventListener("storage", syncAll);
      window.removeEventListener("revalora_support_updated", syncAll);
    };
  }, []);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const pendingProducts = products.filter((p) => p.status === "Pending").length;
  const approvedProducts = products.filter((p) => p.status === "Approved").length;
  const totalRevenue = payments.reduce((s, p) => s + (p.status === "Completed" ? p.amount : 0), 0);
  const totalCommission = payments.reduce((s, p) => s + (p.status === "Completed" ? p.commission : 0), 0);
  const pendingPayouts = payoutRequests
    .filter((w) => w.status === "Pending Admin" || w.status === "Processing")
    .reduce((s, w) => s + (Number(w.amount) || 0), 0);
  const pendingPayoutCount = payoutRequests.filter((w) => w.status === "Pending Admin" || w.status === "Processing").length;
  const totalPaidToSellers = payoutRequests
    .filter((w) => w.status === "Paid" || w.status === "Completed")
    .reduce((s, w) => s + (Number(w.amount) || 0), 0);

  function openProcessPayout(req) {
    setProcessPayoutModal({
      req,
      status: req.status === "Pending Admin" ? "Paid" : req.status,
      adminTransferMethod: req.adminTransferMethod || (req.payoutMethod === "bank" ? "Online Bank Transfer (CEFT)" : "Instant Wallet Settlement"),
      reference: req.reference && req.reference !== "Awaiting Admin Transfer" ? req.reference : `CEFT-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10000 + Math.random() * 90000)}`,
      adminNote: req.adminNote || "97% net seller payout manually transferred after verifying completed orders.",
    });
  }

  function handleConfirmManualPayout() {
    if (!processPayoutModal) return;
    const { req, status, adminTransferMethod, reference, adminNote } = processPayoutModal;
    const todayStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const patch = {
      status,
      adminTransferMethod,
      reference: status === "Rejected" ? "Request Rejected by Admin" : (reference.trim() || "MANUAL-ADMIN-PAID"),
      adminNote: adminNote.trim(),
      paidDate: status === "Paid" ? todayStr : (status === "Rejected" ? todayStr : ""),
    };
    const updated = updateSellerWithdrawal(req.id, patch);
    setPayoutRequests(updated);
    logActivity(
      `Seller Payout ${status}`,
      req.id,
      `${status === "Paid" ? `Manually paid Rs. ${Number(req.amount).toLocaleString()} via ${adminTransferMethod} (Ref: ${patch.reference})` : `Updated payout request status to ${status}`}`
    );
    setProcessPayoutModal(null);
    setPayoutToast(
      status === "Paid"
        ? `✓ Manually paid Rs. ${Number(req.amount).toLocaleString()} to ${req.sellerName || req.accountHolder} (Ref: ${patch.reference})`
        : `✓ Updated payout request ${req.id} to "${status}"`
    );
    setTimeout(() => setPayoutToast(""), 4500);
  }

  const openPage = (next) => {
    setPage(next);
    setSearch("");
    setCategory("All");
    setSearchStatus("All");
    setComplaintEdit(null);
    setOpenModal(null);
    setSupportReply(null);
  };

  const logActivity = (action, target, details) => {
    const now = new Date();
    const stamp = now.toLocaleDateString("en-LK") + " " + now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setActivityLogs((logs) => [
      { id: "LOG-" + (logs.length + 1 + 100), admin: "admin@revalora.lk", action, target, details, timestamp: stamp },
      ...logs,
    ].slice(0, 200));
  };

  function toggleUser(id) {
    const existing = users.find((u) => u.id === id);
    if (!existing) return;
    const nextStatus = existing.status === "Active" ? "Blocked" : "Active";
    const updatedTarget = { ...existing, status: nextStatus };

    setUsers((us) => us.map((u) => (u.id === id ? updatedTarget : u)));
    setUserAdminStatus(updatedTarget, nextStatus);

    if (/^\d+$/.test(String(id))) {
      api.updateAdminUserStatus(id, nextStatus).catch(() => {});
    }

    logActivity(
      nextStatus === "Blocked" ? "User Blocked" : "User Activated",
      existing.email || String(id),
      `${nextStatus} user account (${existing.name})`
    );
    setPayoutToast(
      nextStatus === "Blocked"
        ? `🚫 Blocked user "${existing.name}" (${existing.email}). They can no longer log in.`
        : `✓ Activated user "${existing.name}" (${existing.email}).`
    );
    setTimeout(() => setPayoutToast(""), 4000);
  }

  function deleteUser(userObj) {
    if (!userObj) return;

    const emailLower = String(userObj.email || "").toLowerCase();
    const isTargetSuper = emailLower === "admin@revalora.lk" || userObj.isSuperAdmin || userObj.role === "Super Admin";
    const isTargetAdmin = isTargetSuper || String(userObj.role || "").toLowerCase().includes("admin");

    if (isTargetSuper) {
      alert("❌ Permission Denied: Super Admin profile is permanently protected and cannot be deleted.");
      return;
    }

    if (isTargetAdmin && !isSuperAdmin) {
      alert("❌ Permission Denied: Standard Administrators cannot delete admin accounts. Only Super Admin has this privilege.");
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete "${userObj.name}" (${userObj.email})?`)) {
      return;
    }

    const success = deleteUserAccountByAdmin(userObj);
    if (success !== false) {
      setUsers((us) => us.filter((u) => u.id !== userObj.id));
      setAdminList((al) => al.filter((a) => a.id !== userObj.id && String(a.email || "").toLowerCase() !== emailLower));
      setProducts(loadAdminMaterials());

      if (/^\d+$/.test(String(userObj.id))) {
        api.deleteAdminUser(userObj.id).catch(() => {});
      }

      logActivity("User Profile Deleted", userObj.email || String(userObj.id), `Deleted user profile (${userObj.name})`);
      setPayoutToast(`🗑️ Deleted profile "${userObj.name}" (${userObj.email}).`);
      setTimeout(() => setPayoutToast(""), 4500);
    }
  }

  function handleAddAdminSubmit(e) {
    e.preventDefault();
    setAdminFormErr("");

    if (!isSuperAdmin) {
      setAdminFormErr("Only Super Admin has privilege to add new administrators.");
      return;
    }

    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password.trim()) {
      setAdminFormErr("Please fill in name, email and password.");
      return;
    }

    if (adminForm.password.length < 6) {
      setAdminFormErr("Password must be at least 6 characters.");
      return;
    }

    const res = registerAdminBySuperAdmin(adminForm);
    if (!res.success) {
      setAdminFormErr(res.message || "Failed to create administrator.");
      return;
    }

    setAdminList(loadAdminsFromStorage());
    setShowAddAdminModal(false);
    setAdminForm({ name: "", email: "", password: "", phone: "", district: "Colombo" });
    logActivity("Admin Created", res.admin.email, `Super Admin created new admin (${res.admin.name})`);
    setPayoutToast(`👑 New Administrator "${res.admin.name}" (${res.admin.email}) added successfully!`);
    setTimeout(() => setPayoutToast(""), 5000);
  }

  function updateProduct(id, status) {
    setProducts((ps) => {
      const next = ps.map((p) => (p.id === id ? { ...p, status } : p));
      const rawMaterials = getMarketplaceMaterials().map((m) =>
        m.id === id ? { ...m, status } : m
      );
      saveMarketplaceMaterials(rawMaterials);
      return next;
    });
    if (/^\d+$/.test(String(id))) {
      api.updateMaterial(id, { status }).catch((e) => console.warn("Failed updating product status on backend:", e));
    }
    logActivity("Material " + status.toLowerCase(), String(id), status + " marketplace listing");
  }

  const complaintStatuses = ["Open", "Investigating", "Resolved", "Dismissed"];
  const filteredComplaints = complaints.filter((c) => {
    const match = `${c.id} ${c.reporter} ${c.reported} ${c.category}`.toLowerCase().includes(search.toLowerCase());
    return match;
  });

  function updateComplaint(id, status, notes) {
    setComplaints((cs) => {
      const updated = cs.map((c) => c.id === id ? { ...c, status, adminNotes: notes } : c);
      try {
        localStorage.setItem("revalora_complaints", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    logActivity("Complaint " + status.toLowerCase(), id, "Updated complaint status + notes");
    setOpenModal(null);
    setComplaintEdit(null);
  }

  function createComplaint() {
    if (!newComplaintForm.reporter.trim() || !newComplaintForm.reported.trim() || !newComplaintForm.reason.trim()) return;
    const item = {
      id: "C-" + Math.floor(1000 + Math.random() * 9000),
      reporter: newComplaintForm.reporter.trim(),
      reporterRole: newComplaintForm.reporterRole,
      reported: newComplaintForm.reported.trim(),
      category: newComplaintForm.category,
      reason: newComplaintForm.reason.trim(),
      description: newComplaintForm.description.trim(),
      status: "Open",
      date: new Date().toISOString().slice(0, 10),
      adminNotes: "",
    };
    setComplaints((cs) => {
      const updated = [item, ...cs];
      try {
        localStorage.setItem("revalora_complaints", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    logActivity("Complaint Logged", item.id, item.category + " dispute filed");
    setOpenModal(null);
    setNewComplaintForm({ reporter: "", reporterRole: "Buyer", reported: "", category: "Quality", reason: "", description: "" });
  }

  const paymentMethods = ["Bank", "Card", "COD"];
  const paymentStatuses = ["Completed", "Pending", "Refunded"];
  const [payMethod, setPayMethod] = useState("All");
  const [payStatus, setPayStatus] = useState("All");
  const filteredPayments = payments.filter((p) => {
    const match = `${p.id} ${p.orderId} ${p.buyer} ${p.seller}`.toLowerCase().includes(search.toLowerCase());
    const m = payMethod === "All" || p.method === payMethod;
    const s = payStatus === "All" || p.status === payStatus;
    return match && m && s;
  });

  function refundPayment(id) {
    setPayments((ps) => ps.map((p) => p.id === id ? { ...p, status: "Refunded" } : p));
    logActivity("Payment Refunded", id, "Initiated refund to buyer");
  }

  function exportCSV(filename, rows) {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const escape = (v) => String(v ?? "").includes(",") || String(v).includes('"') ? '"' + String(v).replace(/"/g, '""') + '"' : v;
    const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const appStatuses = ["Pending", "Verified", "Rejected"];
  const [verifyAction, setVerifyAction] = useState("");
  const [verifyReason, setVerifyReason] = useState("");

  function verifySeller(id, status, reason) {
    setSellerApps((apps) => {
      const updated = apps.map((a) => a.id === id ? { ...a, status, rejectionReason: reason || "" } : a);
      try {
        localStorage.setItem("revalora_seller_applications", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      const app = sellerApps.find((a) => a.id === id);
      if (app) {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k === "revalora_seller_profile" || k.startsWith("revalora_seller_profile__"))) {
            try {
              const savedProfile = JSON.parse(localStorage.getItem(k) || "{}");
              if (
                k === app.userScope ||
                (app.businessName && app.businessName === savedProfile.name) ||
                (app.email && app.email === savedProfile.email)
              ) {
                const newProf = {
                  ...savedProfile,
                  verificationStatus: status,
                  verificationReason: reason || "",
                };
                localStorage.setItem(k, JSON.stringify(newProf));
              }
            } catch {}
          }
        }
      }
      saveMarketplaceMaterials(getMarketplaceMaterials());
    } catch {}

    logActivity("Seller " + status.toLowerCase(), id, reason ? reason : "Verification status updated");
    setOpenModal(null);
    setVerifyAction("");
    setVerifyReason("");
  }

  const announcementTypes = ["Info", "Warning", "Promotion"];
  const announcementAudiences = ["All", "Buyers", "Sellers"];
  const [editAnnounce, setEditAnnounce] = useState(null);
  const [announceForm, setAnnounceForm] = useState({ title: "", message: "", audience: "All", type: "Info", status: "Draft" });

  function saveAnnouncement() {
    if (editAnnounce) {
      setAnnouncements((as) => as.map((a) => a.id === editAnnounce.id ? { ...a, ...announceForm } : a));
      logActivity("Announcement Edited", editAnnounce.id, `Updated "${announceForm.title}"`);
    } else {
      const id = "ANN-" + (announcements.length + 100 + announcements.length);
      const now = new Date();
      const sent = announceForm.status === "Sent" ? now.toISOString().slice(0, 10) : "";
      const newAnn = { id, ...announceForm, sentDate: sent };
      setAnnouncements([newAnn, ...announcements]);
      logActivity("Announcement Created", id, `Sent to ${announceForm.audience}`);
      if (announceForm.status === "Sent") {
        addMarketplaceNotification({
          title: announceForm.title,
          desc: announceForm.message,
          type: "announcement",
          link: "/marketplace",
          icon: "📢",
        });
      }
    }
    setEditAnnounce(null);
    setAnnounceForm({ title: "", message: "", audience: "All", type: "Info", status: "Draft" });
    setOpenModal(null);
  }

  const [editPromo, setEditPromo] = useState(null);
  const [promoForm, setPromoForm] = useState({
    image: "",
    status: "Active",
  });

  function savePromotion() {
    if (!promoForm.image) return;
    const todayStr = new Date().toISOString().slice(0, 10);
    let updated;
    if (editPromo) {
      updated = promotions.map((p) =>
        p.id === editPromo.id
          ? {
              ...p,
              image: promoForm.image,
              status: promoForm.status || "Active",
              bannerOnly: true,
            }
          : p
      );
      setPromotions(updated);
      logActivity("Promotion Banner Updated", editPromo.id, "Updated promotional banner image");
    } else {
      const nextNum = promotions.length + 105;
      const id = "PROM-" + nextNum;
      const newBanner = {
        id,
        title: `Promotion Banner #${nextNum}`,
        type: "Banner",
        badge: "🎯 PROMOTION",
        image: promoForm.image,
        link: "/marketplace",
        startDate: todayStr,
        endDate: "2026-12-31",
        status: promoForm.status || "Active",
        bannerOnly: true,
      };
      updated = [newBanner, ...promotions];
      setPromotions(updated);
      logActivity("Promotion Banner Uploaded", id, "Uploaded new promotional banner");
    }
    saveMarketplacePromotions(updated);
    setEditPromo(null);
    setPromoForm({ image: "", status: "Active" });
    setOpenModal(null);
  }

  const updateSetting = (k, v) => setSettings((s) => ({ ...s, [k]: v }));

  const priorities = ["Low", "Medium", "High", "Urgent"];
  const ticketStatuses = ["Open", "In Progress", "Closed"];
  const [assignTo, setAssignTo] = useState("");

  function updateTicket(id, status, assigned) {
    const updated = updateSupportTicketStatus(id, status, assigned);
    setSupportTickets(updated);
    setSupportReply((prev) => {
      if (!prev || prev.id !== id) return prev;
      const found = updated.find((t) => t.id === id);
      return found ? { ...found, text: prev.text || "" } : prev;
    });
    logActivity("Ticket " + status.toLowerCase(), id, assigned ? `Assigned to ${assigned}` : "Status updated");
  }

  function addReply(id, text) {
    const updated = appendSupportChatReply(id, text, "admin");
    setSupportTickets(updated);
    const updatedTicket = updated.find((t) => t.id === id);
    setSupportReply((r) => (r ? { ...(updatedTicket || r), text: "" } : null));
  }

  const filteredTickets = supportTickets.filter((t) =>
    `${t.id} ${t.user} ${t.subject}`.toLowerCase().includes(search.toLowerCase())
  );

  const sidebarGroups = [
    {
      label: "ADMIN",
      links: [
        { page: "Dashboard", icon: "⊞", label: "Dashboard" },
        { page: "AdminTeam", icon: "🛡️", label: "Admin Management" },
        { page: "Payments", icon: "💳", label: "Seller Payouts" },
        { page: "Users", icon: "👤", label: "Users" },
        { page: "SellerVerification", icon: "✅", label: "Seller Verification" },
        { page: "Materials", icon: "♻", label: "Materials" },
        { page: "Orders", icon: "📋", label: "Orders" },
        { page: "Categories", icon: "📊", label: "Categories" },
      ],
    },
    {
      label: "MANAGEMENT",
      links: [
        { page: "Reports", icon: "🚩", label: "Reports & Complaints" },
        { page: "Announcements", icon: "🔔", label: "Announcements" },
        { page: "Promotions", icon: "🎯", label: "Promotions" },
        { page: "ActivityLog", icon: "📜", label: "Activity Log" },
      ],
    },
    {
      label: "SYSTEM",
      links: [
        { page: "Settings", icon: "⚙", label: "Settings" },
        { page: "Analytics", icon: "📈", label: "Analytics" },
        { page: "Support", icon: "🎧", label: "Support Desk" },
      ],
    },
    {
      label: "NAVIGATION",
      links: [
        { page: "__marketplace", icon: "🛒", label: "Marketplace", href: "/marketplace" },
        { page: "__home", icon: "←", label: "Back to Home", href: "/" },
      ],
    },
  ];

  return (
    <div className="sl-layout">

      <aside className="sl-sidebar">
        <a href="/" className="sl-brand">
          <img src="/revalora-logo.png" alt="Revalora" />
        </a>
        <nav className="sl-nav">
          {sidebarGroups.map((g) => (
            <div key={g.label} className="sl-nav-group">
              <p className="sl-menu-label">{g.label}</p>
              {g.links.map((l) =>
                l.href ? (
                  <a key={l.page} href={l.href} className="sl-link">
                    <span className="sl-link-icon">{l.icon}</span>
                    {l.label}
                  </a>
                ) : (
                  <button
                    key={l.page}
                    className={`sl-link${page === l.page ? " sl-link-active" : ""}`}
                    style={{ border: "none", background: page === l.page ? undefined : "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit", width: "100%" }}
                    onClick={() => openPage(l.page)}
                  >
                    <span className="sl-link-icon">{l.icon}</span>
                    {l.label}
                  </button>
                )
              )}
            </div>
          ))}
        </nav>
        <p className="sl-sidebar-foot">⊙ Admin Panel</p>
      </aside>

      <div className="sl-body">
        <div className="sl-topbar">
          <div>
            <p className="sl-eyebrow">ADMIN PANEL</p>
            <h1 className="sl-title">{page === "Dashboard" ? "Dashboard Overview" : page === "Payments" ? "Seller Payouts & Commission Ledger" : page.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {pendingPayoutCount > 0 && (
              <button
                type="button"
                className="sl-btn-primary"
                style={{ padding: "8px 14px", fontSize: 12 }}
                onClick={() => openPage("Payments")}
              >
                💸 {pendingPayoutCount} Pending Seller Payout{pendingPayoutCount > 1 ? "s" : ""} ({money(pendingPayouts)})
              </button>
            )}
            <span
              className={`sl-badge ${isSuperAdmin ? "badge-completed" : "badge-dispatched"}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", fontWeight: 700 }}
            >
              {isSuperAdmin ? "👑 Super Admin" : "🛡️ Standard Admin"}
            </span>
          </div>
        </div>

        {payoutToast && (
          <div style={{ margin: "0 0 18px", padding: "12px 18px", borderRadius: 12, background: "#e3f5e8", border: "1.5px solid #2d7a47", color: "#195230", fontWeight: 700, fontSize: 13 }}>
            {payoutToast}
          </div>
        )}

        {page === "Dashboard" && (
          <>
            <div className="sl-stats sl-stats-4">
              <div className="sl-stat sl-stat-green-bg">
                <p className="sl-stat-lbl">TOTAL USERS</p>
                <p className="sl-stat-num">{users.length}</p>
                <p className="sl-stat-sub">Registered accounts</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">LISTED MATERIALS</p>
                <p className="sl-stat-num">{products.length}</p>
                <p className="sl-stat-sub">Marketplace listings</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">PENDING REVIEW</p>
                <p className="sl-stat-num sl-stat-warn">{pendingProducts}</p>
                <p className="sl-stat-sub">Awaiting approval</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">TOTAL ORDERS</p>
                <p className="sl-stat-num">{orders.length}</p>
                <p className="sl-stat-sub">All transactions</p>
              </div>
            </div>

            <div className="sl-card" style={{ border: pendingPayoutCount > 0 ? "1.5px solid #e6a817" : undefined }}>
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">💸 Seller Payout Requests (Manual Admin Bank Transfer)</p>
                  <p className="sl-card-sub">Sellers request their 97% net earnings (after 3% website fee) — Admin manually transfers to Seller's bank/wallet</p>
                </div>
                <button className="sl-btn-primary" onClick={() => openPage("Payments")}>
                  Manage All Payouts ({payoutRequests.length}) →
                </button>
              </div>
              <table className="sl-table">
                <thead>
                  <tr>
                    <th>REQ ID</th>
                    <th>SELLER</th>
                    <th>BANK / WALLET ACCOUNT</th>
                    <th>NET AMOUNT (97%)</th>
                    <th>REQUESTED</th>
                    <th>STATUS</th>
                    <th>MANUAL ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {payoutRequests.slice(0, 4).map((w) => (
                    <tr key={w.id}>
                      <td><span className="sl-ord-id">{w.id}</span></td>
                      <td>
                        <p className="sl-buyer-name">{w.sellerName || w.accountHolder || "Seller"}</p>
                        {w.sellerNote && <p className="sl-mat-cat" style={{ maxWidth: 200 }}>“{w.sellerNote}”</p>}
                      </td>
                      <td>
                        {w.payoutMethod === "wallet" ? (
                          <div>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: 12, color: "#122417" }}>{w.method}</p>
                            <p style={{ margin: 0, fontSize: 11, color: "#5e7a65" }}>{w.walletId}</p>
                          </div>
                        ) : (
                          <div>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: 12, color: "#122417" }}>{w.bankName || w.method} — {w.branchName}</p>
                            <p style={{ margin: 0, fontSize: 11, color: "#5e7a65" }}>A/C: <strong>{w.accountNumber}</strong> ({w.accountHolder})</p>
                          </div>
                        )}
                      </td>
                      <td className="sl-td-price" style={{ color: "#1b5e38", fontWeight: 800 }}>Rs. {Number(w.amount).toLocaleString()}</td>
                      <td className="sl-td-date">{w.date}</td>
                      <td>
                        <span className={`sl-badge ${badgeCls(w.status)}`}>
                          {w.status === "Pending Admin" ? "⏳ Pending Admin" : w.status === "Paid" ? "✓ Paid Manually" : w.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className={w.status === "Pending Admin" || w.status === "Processing" ? "sl-btn-primary" : "sl-act-edit"}
                          style={w.status === "Pending Admin" || w.status === "Processing" ? { padding: "6px 12px", fontSize: 12 } : undefined}
                          onClick={() => openProcessPayout(w)}
                        >
                          {w.status === "Pending Admin" || w.status === "Processing" ? "💸 Process & Pay" : "Update"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {payoutRequests.length === 0 && (
                    <tr><td colSpan="7"><div className="sl-empty"><span>💸</span><p>No seller payout requests yet.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Materials Awaiting Review</p>
                  <p className="sl-card-sub">Approve or reject submitted marketplace listings</p>
                </div>
                <button className="sl-btn-outline" onClick={() => openPage("Materials")}>View all →</button>
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>MATERIAL</th><th>SELLER</th><th>PRICE</th><th>STATUS</th><th>ACTIONS</th></tr>
                </thead>
                <tbody>
                  {products.filter((p) => p.status === "Pending").map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="sl-mat-cell">
                          <div className="sl-mat-thumb"><span>♻</span></div>
                          <div>
                            <p className="sl-mat-name">{p.name}</p>
                            <p className="sl-mat-cat">{p.id}</p>
                          </div>
                        </div>
                      </td>
                      <td>{p.seller}</td>
                      <td className="sl-td-price">{p.price}</td>
                      <td><span className={`sl-badge ${badgeCls(p.status)}`}>{p.status}</span></td>
                      <td>
                        <div className="sl-row-actions">
                          <button className="sl-act-edit" onClick={() => updateProduct(p.id, "Approved")}>Approve</button>
                          <button className="sl-act-del" onClick={() => updateProduct(p.id, "Rejected")}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pendingProducts === 0 && (
                    <tr><td colSpan="5"><div className="sl-empty"><span>✓</span><p>All materials have been reviewed.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Recent Orders</p>
                  <p className="sl-card-sub">Overview of recent marketplace transactions</p>
                </div>
                <button className="sl-btn-outline" onClick={() => openPage("Orders")}>View orders →</button>
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>ORDER ID</th><th>BUYER</th><th>MATERIAL</th><th>TOTAL</th><th>STATUS</th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td><span className="sl-ord-id">{o.id}</span></td>
                      <td><p className="sl-buyer-name">{o.buyer}</p></td>
                      <td>{o.material}</td>
                      <td className="sl-td-price">{o.total}</td>
                      <td><span className={`sl-badge ${badgeCls(o.status)}`}>{o.status}</span></td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan="5"><div className="sl-empty"><span>📋</span><p>No orders found.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {page === "AdminTeam" && (
          <div className="sl-card">
            <div className="sl-card-hd" style={{ flexWrap: "wrap", gap: 12 }}>
              <div>
                <p className="sl-card-title">Administrator Management &amp; Access Control</p>
                <p className="sl-card-sub">Manage platform administrators, permissions, and roles</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className={`sl-badge ${isSuperAdmin ? "badge-completed" : "badge-dispatched"}`}>
                  Logged in as: {isSuperAdmin ? "👑 Super Admin" : "🛡️ Standard Admin"}
                </span>
                {isSuperAdmin && (
                  <button
                    type="button"
                    className="sl-btn-primary"
                    style={{ padding: "8px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}
                    onClick={() => {
                      setAdminFormErr("");
                      setShowAddAdminModal(true);
                    }}
                  >
                    <span>➕</span> Add New Admin
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, margin: "14px 0" }}>
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 18 }}>👑</span>
                  <strong style={{ color: "#166534", fontSize: 14 }}>Super Admin Privileges</strong>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "#15803d", lineHeight: 1.6 }}>
                  <li><strong>Add New Administrators:</strong> Exclusive power to create &amp; invite staff admins.</li>
                  <li><strong>Admin Management:</strong> Can deactivate or remove staff admins.</li>
                  <li><strong>Permanent Protection:</strong> Super Admin profile can <em>NEVER</em> be deleted by anyone.</li>
                  <li><strong>Root Control:</strong> Unrestricted access to all platform operations.</li>
                </ul>
              </div>

              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 18 }}>🛡️</span>
                  <strong style={{ color: "#1e293b", fontSize: 14 }}>Standard Admin Privileges</strong>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "#475569", lineHeight: 1.6 }}>
                  <li><strong>Full Operations:</strong> Approve/reject materials, manage orders &amp; shipments.</li>
                  <li><strong>User Management:</strong> Manage &amp; delete buyer/seller accounts.</li>
                  <li><strong>Support &amp; Disputes:</strong> Resolve customer tickets &amp; buyer disputes.</li>
                  <li><strong>Protected Boundary:</strong> Cannot delete Super Admin or create new admins.</li>
                </ul>
              </div>
            </div>

            <table className="sl-table">
              <thead>
                <tr>
                  <th>ADMINISTRATOR</th>
                  <th>EMAIL</th>
                  <th>ADMIN ROLE</th>
                  <th>ASSIGNED PRIVILEGES</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {adminList.map((a) => {
                  const isRowSuper = a.isSuperAdmin || String(a.email || "").toLowerCase() === "admin@revalora.lk";
                  return (
                    <tr key={a.id}>
                      <td>
                        <div className="sl-mat-cell">
                          <div className="sl-mat-thumb" style={{ background: isRowSuper ? "#fef3c7" : "#e0e7ff" }}>
                            <span>{isRowSuper ? "👑" : "🛡️"}</span>
                          </div>
                          <div>
                            <p className="sl-mat-name">{a.name}</p>
                            <p className="sl-mat-cat">{a.district} · {a.phone || "No phone"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="sl-td-muted">{a.email}</td>
                      <td>
                        <span className={`sl-badge ${isRowSuper ? "badge-completed" : "badge-dispatched"}`} style={{ fontWeight: 700 }}>
                          {isRowSuper ? "👑 Super Admin" : "🛡️ Standard Admin"}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: "#475569", maxWidth: 280 }}>
                        {a.privileges}
                      </td>
                      <td>
                        <span className={`sl-badge ${badgeCls(a.status)}`}>{a.status}</span>
                      </td>
                      <td>
                        <div className="sl-row-actions">
                          {isRowSuper ? (
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#166534", background: "#dcfce7", padding: "4px 8px", borderRadius: 4 }}>
                              🔒 System Protected
                            </span>
                          ) : isSuperAdmin ? (
                            <>
                              <button
                                className={a.status === "Active" ? "sl-act-view" : "sl-act-edit"}
                                onClick={() => {
                                  const newStatus = a.status === "Active" ? "Blocked" : "Active";
                                  setUserAdminStatus(a, newStatus);
                                  setAdminList(loadAdminsFromStorage());
                                  logActivity(`Admin Status: ${newStatus}`, a.email, `Super Admin changed admin status`);
                                }}
                              >
                                {a.status === "Active" ? "Block" : "Activate"}
                              </button>
                              <button className="sl-act-del" onClick={() => deleteUser(a)}>
                                🗑 Delete Admin
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: 12, color: "#64748b", fontStyle: "italic" }}>
                              🔒 Protected
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {page === "Users" && (
          <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">User Management</p>
                <p className="sl-card-sub">Manage buyer and seller accounts</p>
              </div>
              <span className={`sl-badge badge-completed`}>{users.length} users</span>
            </div>

            <div className="sl-ord-ctrl">
              <div className="sl-tabs" />
              <input className="sl-search" placeholder="Search users…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <table className="sl-table">
              <thead>
                <tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>STATUS</th><th>ACTION</th></tr>
              </thead>
              <tbody>
                {users.filter((u) =>
                  `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(search.toLowerCase())
                ).map((u) => {
                  const isUserSuper = u.isSuperAdmin || String(u.email || "").toLowerCase() === "admin@revalora.lk";
                  const isUserAdmin = isUserSuper || String(u.role || "").toLowerCase().includes("admin");
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="sl-mat-cell">
                          <div className="sl-mat-thumb"><span>👤</span></div>
                          <div>
                            <p className="sl-mat-name">{u.name}</p>
                            <p className="sl-mat-cat">{u.role}</p>
                          </div>
                        </div>
                      </td>
                      <td className="sl-td-muted">{u.email}</td>
                      <td><span className={`sl-method ${u.role === "Seller" ? "mth-del" : "mth-col"}`}>{u.role === "Seller" ? "🏭" : "🛒"} {u.role}</span></td>
                      <td><span className={`sl-badge ${badgeCls(u.status)}`}>{u.status}</span></td>
                      <td>
                        <div className="sl-row-actions">
                          {isUserSuper ? (
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#166534", background: "#dcfce7", padding: "4px 8px", borderRadius: 4 }}>
                              🔒 Super Admin (Protected)
                            </span>
                          ) : isUserAdmin ? (
                            isSuperAdmin ? (
                              <>
                                <button className={u.status === "Active" ? "sl-act-view" : "sl-act-edit"} onClick={() => toggleUser(u.id)}>
                                  {u.status === "Active" ? "Block" : "Activate"}
                                </button>
                                <button className="sl-act-del" onClick={() => deleteUser(u)}>
                                  🗑 Delete Admin
                                </button>
                              </>
                            ) : (
                              <span style={{ fontSize: 12, color: "#64748b", fontStyle: "italic" }}>
                                🔒 Protected Admin
                              </span>
                            )
                          ) : (
                            <>
                              <button className={u.status === "Active" ? "sl-act-view" : "sl-act-edit"} onClick={() => toggleUser(u.id)}>
                                {u.status === "Active" ? "Block" : "Activate"}
                              </button>
                              <button className="sl-act-del" onClick={() => deleteUser(u)}>
                                🗑 Delete Profile
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {users.filter((u) =>
                  `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(search.toLowerCase())
                ).length === 0 && (
                  <tr><td colSpan="5"><div className="sl-empty"><span>👤</span><p>No users found.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {page === "Materials" && (
          <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Material Management</p>
                <p className="sl-card-sub">Review listings submitted by marketplace sellers</p>
              </div>
              <span className={`sl-badge badge-pending`}>{pendingProducts} pending</span>
            </div>

            <div className="sl-ord-ctrl">
              <div className="sl-tabs">
                {["All", "Plastic", "Paper", "Glass", "Metal"].map((c) => (
                  <button key={c} className={`sl-tab${category === c ? " sl-tab-on" : ""}`} onClick={() => setCategory(c)}>
                    {c}
                  </button>
                ))}
              </div>
              <input className="sl-search" placeholder="Search materials…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <table className="sl-table">
              <thead>
                <tr><th>MATERIAL</th><th>CATEGORY</th><th>SELLER</th><th>PRICE</th><th>STATUS</th><th>ACTIONS</th></tr>
              </thead>
              <tbody>
                {products.filter((p) => {
                  const match = `${p.name} ${p.seller} ${p.category}`.toLowerCase().includes(search.toLowerCase());
                  const cat = category === "All" || p.category === category;
                  return match && cat;
                }).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="sl-mat-cell">
                        <div className="sl-mat-thumb"><span>♻</span></div>
                        <div>
                          <p className="sl-mat-name">{p.name}</p>
                          <p className="sl-mat-cat">{p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>{p.seller}</td>
                    <td className="sl-td-price">{p.price}</td>
                    <td><span className={`sl-badge ${badgeCls(p.status)}`}>{p.status}</span></td>
                    <td>
                      <div className="sl-row-actions">
                        <button className="sl-act-edit" disabled={p.status === "Approved"} onClick={() => updateProduct(p.id, "Approved")}>Approve</button>
                        <button className="sl-act-del" disabled={p.status === "Rejected"} onClick={() => updateProduct(p.id, "Rejected")}>Reject</button>
                        {p.status !== "Pending" && (
                          <button className="sl-act-view" onClick={() => updateProduct(p.id, "Pending")}>Reset</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {products.filter((p) => {
                  const match = `${p.name} ${p.seller} ${p.category}`.toLowerCase().includes(search.toLowerCase());
                  const cat = category === "All" || p.category === category;
                  return match && cat;
                }).length === 0 && (
                  <tr><td colSpan="6"><div className="sl-empty"><span>♻</span><p>No materials found.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {page === "Orders" && (
          <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Order Management</p>
                <p className="sl-card-sub">Review orders and delivery or pickup methods</p>
              </div>
              <span className={`sl-badge badge-processing`}>{orders.length} orders</span>
            </div>

            <div className="sl-ord-ctrl">
              <div className="sl-tabs" />
              <input className="sl-search" placeholder="Search orders…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <table className="sl-table">
              <thead>
                <tr><th>ORDER ID</th><th>BUYER</th><th>MATERIAL</th><th>TOTAL</th><th>METHOD</th><th>STATUS</th></tr>
              </thead>
              <tbody>
                {orders.filter((o) =>
                  `${o.id} ${o.buyer} ${o.material}`.toLowerCase().includes(search.toLowerCase())
                ).map((o) => (
                  <tr key={o.id}>
                    <td><span className="sl-ord-id">{o.id}</span></td>
                    <td><p className="sl-buyer-name">{o.buyer}</p></td>
                    <td>{o.material}</td>
                    <td className="sl-td-price">{o.total}</td>
                    <td><span className={`sl-method ${o.method === "Delivery" ? "mth-del" : "mth-col"}`}>{o.method === "Delivery" ? "🚚" : "🏭"} {o.method}</span></td>
                    <td><span className={`sl-badge ${badgeCls(o.status)}`}>{o.status}</span></td>
                  </tr>
                ))}
                {orders.filter((o) =>
                  `${o.id} ${o.buyer} ${o.material}`.toLowerCase().includes(search.toLowerCase())
                ).length === 0 && (
                  <tr><td colSpan="6"><div className="sl-empty"><span>📋</span><p>No orders found.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {page === "Categories" && (
          <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Marketplace Categories</p>
                <p className="sl-card-sub">Current material categories in Revalora.lk</p>
              </div>
            </div>

            <table className="sl-table">
              <thead>
                <tr><th>CATEGORY</th><th>LISTINGS</th><th>STATUS</th></tr>
              </thead>
              <tbody>
                {["Plastic", "Paper", "Glass", "Metal", "Wood", "Organic"].map((cat) => {
                  const count = products.filter((p) => p.category === cat).length;
                  return (
                    <tr key={cat}>
                      <td>
                        <div className="sl-mat-cell">
                          <div className="sl-mat-thumb"><span>♻</span></div>
                          <div>
                            <p className="sl-mat-name">{cat}</p>
                            <p className="sl-mat-cat">Material category</p>
                          </div>
                        </div>
                      </td>
                      <td className="sl-td-qty">{count} <span className="sl-td-unit">materials</span></td>
                      <td><span className={`sl-badge badge-completed`}>Active</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {page === "Reports" && (
          <>
            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Reports &amp; Complaints</p>
                  <p className="sl-card-sub">Review buyer/seller reports and resolve disputes</p>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <div className="sl-chip-row">
                    <button className={`sl-chip ${searchStatus === "All" ? "on" : ""}`} onClick={() => setSearchStatus("All")}>All</button>
                    {complaintStatuses.map((s) => (
                      <button key={s} className={`sl-chip ${searchStatus === s ? "on" : ""}`} onClick={() => setSearchStatus(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                  <button className="sl-btn-primary" style={{ padding: "7px 14px", fontSize: "12.5px" }} onClick={() => setOpenModal({ type: "new_complaint" })}>+ Log Complaint</button>
                </div>
              </div>
              <div className="sl-ord-ctrl">
                <input className="sl-search" placeholder="Search complaints…" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>ID</th><th>REPORTER</th><th>REPORTED</th><th>CATEGORY</th><th>DATE</th><th>STATUS</th><th>ACTION</th></tr>
                </thead>
                <tbody>
                  {filteredComplaints.filter((c) => searchStatus === "All" || c.status === searchStatus).map((c) => (
                    <tr key={c.id}>
                      <td><span className="sl-ord-id">{c.id}</span></td>
                      <td>{c.reporter} <span className="sl-td-muted">({c.reporterRole})</span></td>
                      <td>{c.reported}</td>
                      <td>{c.category}</td>
                      <td>{fmtDate(c.date)}</td>
                      <td><span className={`sl-badge ${badgeCls(c.status)}`}>{c.status}</span></td>
                      <td>
                        <button className="sl-act-view" onClick={() => {
                          setComplaintEdit({ status: c.status, notes: c.adminNotes || "" });
                          setOpenModal({ type: "complaint", id: c.id });
                        }}>View</button>
                      </td>
                    </tr>
                  ))}
                  {filteredComplaints.filter((c) => searchStatus === "All" || c.status === searchStatus).length === 0 && (
                    <tr><td colSpan="7"><div className="sl-empty"><span>🚩</span><p>No complaints found.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {openModal?.type === "complaint" && (
              <div className="sl-overlay" onClick={(e) => { if (e.target === e.currentTarget) { setOpenModal(null); setComplaintEdit(null); } }}>
                <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                  <div className="sl-modal-hd">
                    <div>
                      <p className="sl-modal-eyebrow">COMPLAINT DETAILS</p>
                      <h2>{openModal.id}</h2>
                    </div>
                    <button className="sl-close-btn" onClick={() => { setOpenModal(null); setComplaintEdit(null); }}>✕</button>
                  </div>
                  <div className="sl-modal-bd">
                    <div className="sl-field-row">
                      <div className="sl-field">
                        <label>Reporter</label>
                        <p>{complaints.find((c) => c.id === openModal.id)?.reporter}</p>
                      </div>
                      <div className="sl-field">
                        <label>Role</label>
                        <p>{complaints.find((c) => c.id === openModal.id)?.reporterRole}</p>
                      </div>
                    </div>
                    <div className="sl-field-row">
                      <div className="sl-field">
                        <label>Reported user</label>
                        <p>{complaints.find((c) => c.id === openModal.id)?.reported}</p>
                      </div>
                      <div className="sl-field">
                        <label>Category</label>
                        <p>{complaints.find((c) => c.id === openModal.id)?.category}</p>
                      </div>
                    </div>
                    <div className="sl-field">
                      <label>Reason</label>
                      <p>{complaints.find((c) => c.id === openModal.id)?.reason}</p>
                    </div>
                    <div className="sl-field">
                      <label>Description</label>
                      <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{complaints.find((c) => c.id === openModal.id)?.description}</p>
                    </div>
                    <div className="sl-field">
                      <label>Status</label>
                      <select className="sl-field input" value={complaintEdit?.status ?? complaints.find((c) => c.id === openModal.id)?.status} onChange={(e) => setComplaintEdit((d) => ({ ...d, status: e.target.value }))}>
                        {complaintStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="sl-field">
                      <label>Admin Notes</label>
                      <textarea className="sl-field input" value={complaintEdit?.notes ?? ""} onChange={(e) => setComplaintEdit((d) => ({ ...d, notes: e.target.value }))} />
                    </div>
                  </div>
                  <div className="sl-modal-ft">
                    <button className="sl-btn-ghost" onClick={() => { setOpenModal(null); setComplaintEdit(null); }}>Cancel</button>
                    <button className="sl-btn-primary" onClick={() => {
                      const c = complaints.find((x) => x.id === openModal.id);
                      if (!c) return;
                      updateComplaint(c.id, complaintEdit?.status ?? c.status, complaintEdit?.notes ?? c.adminNotes ?? "");
                    }}>Save changes</button>
                  </div>
                </div>
              </div>
            )}

            {openModal?.type === "new_complaint" && (
              <div className="sl-overlay" onClick={(e) => { if (e.target === e.currentTarget) setOpenModal(null); }}>
                <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                  <div className="sl-modal-hd">
                    <div>
                      <p className="sl-modal-eyebrow">NEW DISPUTE / COMPLAINT</p>
                      <h2>Log Buyer or Seller Report</h2>
                    </div>
                    <button className="sl-close-btn" onClick={() => setOpenModal(null)}>✕</button>
                  </div>
                  <div className="sl-modal-bd">
                    <div className="sl-field-row">
                      <div className="sl-field">
                        <label>Reporter Name *</label>
                        <input className="sl-field input" placeholder="e.g. Nimal Perera" value={newComplaintForm.reporter} onChange={(e) => setNewComplaintForm((f) => ({ ...f, reporter: e.target.value }))} />
                      </div>
                      <div className="sl-field">
                        <label>Reporter Role</label>
                        <select className="sl-field input" value={newComplaintForm.reporterRole} onChange={(e) => setNewComplaintForm((f) => ({ ...f, reporterRole: e.target.value }))}>
                          <option value="Buyer">Buyer</option>
                          <option value="Seller">Seller</option>
                        </select>
                      </div>
                    </div>
                    <div className="sl-field-row">
                      <div className="sl-field">
                        <label>Reported User / Business *</label>
                        <input className="sl-field input" placeholder="e.g. Sunil Traders" value={newComplaintForm.reported} onChange={(e) => setNewComplaintForm((f) => ({ ...f, reported: e.target.value }))} />
                      </div>
                      <div className="sl-field">
                        <label>Category</label>
                        <select className="sl-field input" value={newComplaintForm.category} onChange={(e) => setNewComplaintForm((f) => ({ ...f, category: e.target.value }))}>
                          <option value="Quality">Quality</option>
                          <option value="Scam">Scam</option>
                          <option value="Delivery">Delivery Delay</option>
                          <option value="Payment">Payment Dispute</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                    <div className="sl-field">
                      <label>Reason / Issue Summary *</label>
                      <input className="sl-field input" placeholder="e.g. Wet cardboard instead of PET bottles" value={newComplaintForm.reason} onChange={(e) => setNewComplaintForm((f) => ({ ...f, reason: e.target.value }))} />
                    </div>
                    <div className="sl-field">
                      <label>Description Details</label>
                      <textarea className="sl-field input" placeholder="Provide full details about the dispute..." value={newComplaintForm.description} onChange={(e) => setNewComplaintForm((f) => ({ ...f, description: e.target.value }))} />
                    </div>
                  </div>
                  <div className="sl-modal-ft">
                    <button className="sl-btn-ghost" onClick={() => setOpenModal(null)}>Cancel</button>
                    <button className="sl-btn-primary" onClick={createComplaint}>Save &amp; Log Report</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {page === "Payments" && (
          <>
            <div className="sl-stats sl-stats-4">
              <div className="sl-stat">
                <p className="sl-stat-lbl">PENDING SELLER REQUESTS</p>
                <p className="sl-stat-num sl-stat-warn">{money(pendingPayouts)}</p>
                <p className="sl-stat-sub">{pendingPayoutCount} request(s) awaiting manual transfer</p>
              </div>
              <div className="sl-stat sl-stat-green-bg">
                <p className="sl-stat-lbl">PAID TO SELLERS (97%)</p>
                <p className="sl-stat-num">{money(totalPaidToSellers)}</p>
                <p className="sl-stat-sub">Settled manually by Admin</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">WEBSITE COMMISSION (3%)</p>
                <p className="sl-stat-num" style={{ color: "#b85c00" }}>{money(totalCommission)}</p>
                <p className="sl-stat-sub">3% platform fee retained</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">GROSS ONLINE VOLUME</p>
                <p className="sl-stat-num">{money(totalRevenue)}</p>
                <p className="sl-stat-sub">Visa · MasterCard · GPay · Sampath · PayPal · PayHere</p>
              </div>
            </div>

            <div className="sl-card" style={{ marginBottom: 22 }}>
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">📤 Seller Payout Requests — Admin Manual Payment Queue</p>
                  <p className="sl-card-sub">
                    Review incoming payout requests from sellers, verify their bank/wallet details, transfer the 97% net amount manually, and record the bank transfer reference.
                  </p>
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    className="sl-btn-outline"
                    onClick={() =>
                      exportCSV(
                        "revalora_seller_payout_requests.csv",
                        payoutRequests.map((w) => ({
                          "Request ID": w.id,
                          "Seller": w.sellerName || w.accountHolder,
                          "Net Amount (Rs.)": w.amount,
                          "Bank / Wallet": w.bankName || w.method,
                          "Branch": w.branchName || "-",
                          "Account Holder": w.accountHolder || "-",
                          "Account / Wallet No": w.accountNumber || w.walletId,
                          "Requested Date": w.date,
                          "Paid Date": w.paidDate || "-",
                          "Transfer Ref": w.reference || "-",
                          "Status": w.status,
                        }))
                      )
                    }
                  >
                    Export Payouts CSV
                  </button>
                </div>
              </div>

              <div className="sl-ord-ctrl">
                <div className="sl-tabs">
                  {["All", "Pending Admin", "Processing", "Paid", "Rejected"].map((st) => (
                    <button
                      key={st}
                      className={`sl-tab${payoutFilter === st ? " sl-tab-on" : ""}`}
                      onClick={() => setPayoutFilter(st)}
                    >
                      {st === "Pending Admin" ? `⏳ Pending Admin (${payoutRequests.filter((w) => w.status === "Pending Admin").length})` : st}
                    </button>
                  ))}
                </div>
                <input
                  className="sl-search"
                  placeholder="Search by Request ID, Seller, Bank or Reference…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <table className="sl-table">
                <thead>
                  <tr>
                    <th>REQUEST ID</th>
                    <th>SELLER</th>
                    <th>SELLER BANK / WALLET DETAILS</th>
                    <th>NET PAYOUT (97%)</th>
                    <th>REQUESTED / PAID DATE</th>
                    <th>ADMIN TRANSFER REF</th>
                    <th>STATUS</th>
                    <th>MANUAL PAY ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {payoutRequests
                    .filter((w) => {
                      const matchSt =
                        payoutFilter === "All" ||
                        w.status === payoutFilter ||
                        (payoutFilter === "Paid" && w.status === "Completed");
                      const matchQ = `${w.id} ${w.sellerName || ""} ${w.accountHolder || ""} ${w.bankName || ""} ${w.accountNumber || ""} ${w.reference || ""}`
                        .toLowerCase()
                        .includes(search.toLowerCase());
                      return matchSt && matchQ;
                    })
                    .map((w) => (
                      <tr key={w.id} style={w.status === "Pending Admin" ? { background: "#fffdf6" } : undefined}>
                        <td><span className="sl-ord-id">{w.id}</span></td>
                        <td>
                          <p className="sl-buyer-name">{w.sellerName || w.accountHolder || "Seller"}</p>
                          {w.sellerNote && (
                            <p style={{ margin: "3px 0 0", fontSize: 11, color: "#7a5900", background: "#fff6db", padding: "3px 7px", borderRadius: 6, display: "inline-block" }}>
                              📝 Seller Note: “{w.sellerNote}”
                            </p>
                          )}
                        </td>
                        <td>
                          {w.payoutMethod === "wallet" ? (
                            <div style={{ fontSize: 12, lineHeight: 1.45 }}>
                              <div style={{ fontWeight: 700, color: "#122417" }}>{w.method}</div>
                              <div style={{ color: "#4d6753" }}>Wallet ID: <strong>{w.walletId}</strong></div>
                              {w.accountHolder && <div style={{ color: "#6b8271", fontSize: 11 }}>Name: {w.accountHolder}</div>}
                            </div>
                          ) : (
                            <div style={{ fontSize: 12, lineHeight: 1.45 }}>
                              <div style={{ fontWeight: 700, color: "#122417" }}>🏦 {w.bankName || w.method} {w.branchName ? `(${w.branchName})` : ""}</div>
                              <div style={{ color: "#195230" }}>A/C No: <strong>{w.accountNumber || "-"}</strong></div>
                              <div style={{ color: "#6b8271", fontSize: 11 }}>Holder: {w.accountHolder || "Seller"}</div>
                            </div>
                          )}
                        </td>
                        <td className="sl-td-price" style={{ fontSize: 14, fontWeight: 800, color: "#195230" }}>
                          Rs. {Number(w.amount).toLocaleString()}
                        </td>
                        <td className="sl-td-date">
                          <div>Req: {w.date}</div>
                          {w.paidDate && <div style={{ fontSize: 11, color: "#2d7a47", fontWeight: 700 }}>Paid: {w.paidDate}</div>}
                        </td>
                        <td>
                          <div style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 700, color: "#122417" }}>
                            {w.reference || "Awaiting Admin Transfer"}
                          </div>
                          {w.adminTransferMethod && (
                            <div style={{ fontSize: 11, color: "#5e7a65" }}>via {w.adminTransferMethod}</div>
                          )}
                          {w.adminNote && (
                            <div style={{ fontSize: 11, color: "#3d6b4c", marginTop: 2 }}>{w.adminNote}</div>
                          )}
                        </td>
                        <td>
                          <span className={`sl-badge ${badgeCls(w.status)}`}>
                            {w.status === "Pending Admin"
                              ? "⏳ Pending Admin"
                              : w.status === "Processing"
                              ? "🔄 Processing"
                              : w.status === "Rejected"
                              ? "✕ Rejected"
                              : "✓ Paid Manually"}
                          </span>
                        </td>
                        <td>
                          <button
                            className={w.status === "Pending Admin" || w.status === "Processing" ? "sl-btn-primary" : "sl-act-edit"}
                            style={w.status === "Pending Admin" || w.status === "Processing" ? { padding: "7px 13px", fontSize: 12 } : undefined}
                            onClick={() => openProcessPayout(w)}
                          >
                            {w.status === "Pending Admin" || w.status === "Processing" ? "💸 Process & Pay →" : "Edit Receipt"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  {payoutRequests.length === 0 && (
                    <tr><td colSpan="8"><div className="sl-empty"><span>📤</span><p>No seller payout requests found.</p></div></td></tr>
                  )}
                </tbody>
              </table>
              <p className="sl-tbl-foot">Showing {payoutRequests.length} seller payout request(s)</p>
            </div>

            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Buyer Online Payment Transactions (3% Commission Ledger)</p>
                  <p className="sl-card-sub">Track online buyer payments and 3% platform commission deductions</p>
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button className="sl-btn-outline" onClick={() => exportCSV("revalora_payments.csv", filteredPayments.map((p) => ({
                    "ID": p.id, "Order": p.orderId, "Buyer": p.buyer, "Seller": p.seller,
                    "Amount (Rs.)": p.amount, "Commission (Rs.)": p.commission, "Method": p.method, "Status": p.status, "Date": p.date,
                  })))}>Export CSV</button>
                </div>
              </div>
              <div className="sl-ord-ctrl">
                <div className="sl-tabs">
                  <button className={`sl-tab${payMethod === "All" ? " sl-tab-on" : ""}`} onClick={() => setPayMethod("All")}>All</button>
                  {paymentMethods.map((m) => (
                    <button key={m} className={`sl-tab${payMethod === m ? " sl-tab-on" : ""}`} onClick={() => setPayMethod(m)}>{m}</button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className={`sl-tab${payStatus === "All" ? " sl-tab-on" : ""}`} onClick={() => setPayStatus("All")}>All</button>
                  {paymentStatuses.map((s) => (
                    <button key={s} className={`sl-tab${payStatus === s ? " sl-tab-on" : ""}`} onClick={() => setPayStatus(s)}>{s}</button>
                  ))}
                </div>
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>ID</th><th>ORDER</th><th>BUYER</th><th>SELLER</th><th>AMOUNT</th><th>COMMISSION (3%)</th><th>METHOD</th><th>STATUS</th><th>ACTION</th></tr>
                </thead>
                <tbody>
                  {filteredPayments.map((p) => (
                    <tr key={p.id}>
                      <td><span className="sl-ord-id">{p.id}</span></td>
                      <td>{p.orderId}</td>
                      <td>{p.buyer}</td>
                      <td>{p.seller}</td>
                      <td className="sl-td-price">{money(p.amount)}</td>
                      <td className="sl-td-price">{money(p.commission)}</td>
                      <td><span className={`sl-method ${p.method === "Bank" ? "mth-del" : p.method === "Card" ? "mth-col" : "badge-pending"}`}>{p.method}</span></td>
                      <td><span className={`sl-badge ${badgeCls(p.status)}`}>{p.status}</span></td>
                      <td>
                        <div className="sl-row-actions">
                          {p.status === "Completed" && (
                            <button className="sl-act-del" onClick={() => refundPayment(p.id)}>Refund</button>
                          )}
                          {p.status === "Pending" && (
                            <button className="sl-act-edit" onClick={() => {
                              setPayments((ps) => ps.map((x) => x.id === p.id ? { ...x, status: "Completed" } : x));
                              logActivity("Payment Completed", p.id, "Marked pending payment as completed");
                            }}>Complete</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPayments.length === 0 && (
                    <tr><td colSpan="9"><div className="sl-empty"><span>💰</span><p>No payments found.</p></div></td></tr>
                  )}
                </tbody>
              </table>
              <p className="sl-tbl-foot">Showing {filteredPayments.length} of {payments.length} transactions</p>
            </div>
          </>
        )}

        {page === "SellerVerification" && (
          <>
            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Seller Verification</p>
                  <p className="sl-card-sub">Review and approve new seller registrations</p>
                </div>
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>APPLICANT</th><th>BUSINESS</th><th>TYPE</th><th>LOCATION</th><th>DOCUMENTS</th><th>APPLIED</th><th>STATUS</th><th>ACTION</th></tr>
                </thead>
                <tbody>
                  {sellerApps.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="sl-mat-cell">
                          <div className="sl-mat-thumb" style={{ overflow: "hidden" }}>
                            {a.avatar ? (
                              <img src={a.avatar} alt={a.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
                            ) : (
                              <span>🏭</span>
                            )}
                          </div>
                          <div>
                            <p className="sl-mat-name">{a.name}</p>
                            <p className="sl-mat-cat">{a.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>
                          <strong>{a.businessName}</strong>
                          {a.tagline && <p style={{ margin: "2px 0 0", fontSize: 11, color: "#6a8a72" }}>{a.tagline}</p>}
                        </div>
                      </td>
                      <td>{a.businessType}</td>
                      <td>{a.location}</td>
                      <td>
                        <div className="sl-doc-chips">
                          {a.documents.map((d, i) => (
                            <button key={i} className="sl-doc-chip" onClick={() => setOpenModal({ type: "doc", id: a.id, doc: d })}>
                              {d}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>{fmtDate(a.appliedDate)}</td>
                      <td><span className={`sl-badge ${badgeCls(a.status)}`}>{a.status}</span></td>
                      <td>
                        <button className="sl-act-view" onClick={() => {
                          setVerifyAction("");
                          setVerifyReason("");
                          setOpenModal({ type: "verify", id: a.id });
                        }}>Review &amp; Verify →</button>
                      </td>
                    </tr>
                  ))}
                  {sellerApps.length === 0 && (
                    <tr><td colSpan="8"><div className="sl-empty"><span>✅</span><p>No seller applications.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {openModal?.type === "verify" && (() => {
              const app = sellerApps.find((a) => a.id === openModal.id);
              if (!app) return null;
              return (
                <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setOpenModal(null)}>
                  <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                    <div className="sl-modal-hd">
                      <div>
                        <p className="sl-modal-eyebrow">SELLER VERIFICATION REVIEW</p>
                        <h2>{app.businessName || app.name}</h2>
                      </div>
                      <button className="sl-close-btn" onClick={() => setOpenModal(null)}>✕</button>
                    </div>
                    <div className="sl-modal-bd">

                      <div style={{ display: "flex", gap: 16, alignItems: "center", background: "#f5f8f5", padding: 14, borderRadius: 10, border: "1px solid #e0e8e0" }}>
                        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#1e5438", color: "#fff", display: "grid", placeItems: "center", overflow: "hidden", flexShrink: 0, fontSize: 26 }}>
                          {app.avatar ? (
                            <img src={app.avatar} alt="logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            <span>🏭</span>
                          )}
                        </div>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ margin: "0 0 2px", fontSize: 16, color: "#0f1f14", fontWeight: 800 }}>{app.businessName}</h3>
                          <p style={{ margin: "0 0 4px", fontSize: 12, color: "#5a7a62" }}>{app.tagline || app.businessType}</p>
                          <span className={`sl-badge ${badgeCls(app.status)}`}>{app.status}</span>
                        </div>
                        <button
                          type="button"
                          className="sl-btn-outline"
                          style={{ fontSize: 11.5, padding: "6px 12px" }}
                          onClick={() => setOpenModal({ type: "profile_view", id: app.id })}
                        >
                          Full Profile ↗
                        </button>
                      </div>

                      <div className="sl-field-row">
                        <div className="sl-field">
                          <label>Business Registration (BR)</label>
                          <p style={{ fontWeight: 700, color: "#1e5438" }}>{app.brNumber}</p>
                        </div>
                        <div className="sl-field">
                          <label>Business Category</label>
                          <p>{app.businessType}</p>
                        </div>
                      </div>

                      <div className="sl-field-row">
                        <div className="sl-field">
                          <label>Contact Phone</label>
                          <p>📞 {app.phone}</p>
                        </div>
                        <div className="sl-field">
                          <label>Contact Email</label>
                          <p>✉ {app.email}</p>
                        </div>
                      </div>

                      <div className="sl-field-row">
                        <div className="sl-field">
                          <label>District / City</label>
                          <p>📍 {app.location}</p>
                        </div>
                        <div className="sl-field">
                          <label>Applied Date</label>
                          <p>🗓 {fmtDate(app.appliedDate)}</p>
                        </div>
                      </div>

                      {app.warehouseAddress && (
                        <div className="sl-field">
                          <label>Warehouse / Storage Yard Address</label>
                          <p>{app.warehouseAddress}</p>
                        </div>
                      )}

                      {app.bio && (
                        <div className="sl-field">
                          <label>Business Description / Bio</label>
                          <p style={{ background: "#fafcfa", padding: 10, borderRadius: 6, border: "1px solid #edf2ed", fontSize: 12.5, lineHeight: 1.5 }}>{app.bio}</p>
                        </div>
                      )}

                      <div className="sl-field">
                        <label>Submitted Verification Documents ({app.documents.length})</label>
                        <div className="sl-doc-chips">
                          {app.documents.map((d, i) => (
                            <button
                              key={i}
                              type="button"
                              className="sl-doc-chip"
                              style={{ padding: "6px 12px", fontSize: 12 }}
                              onClick={() => setOpenModal({ type: "doc", id: app.id, doc: d })}
                            >
                              📄 {d} (Click to Preview)
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ marginTop: 10, paddingTop: 14, borderTop: "1.5px dashed #dde8dd" }}>
                        <div className="sl-field">
                          <label>Admin Verification Decision *</label>
                          <select className="sl-field input" value={verifyAction} onChange={(e) => setVerifyAction(e.target.value)}>
                            <option value="">Select action…</option>
                            {appStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                        {verifyAction === "Rejected" && (
                          <div className="sl-field">
                            <label>Reason for rejection (Visible to Seller) *</label>
                            <textarea
                              className="sl-field input"
                              placeholder="e.g. Incomplete BR certificate or unverified warehouse address."
                              value={verifyReason}
                              onChange={(e) => setVerifyReason(e.target.value)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="sl-modal-ft">
                      <button className="sl-btn-ghost" onClick={() => setOpenModal(null)}>Cancel</button>
                      <button
                        className={verifyAction === "Rejected" ? "sl-btn-danger" : "sl-btn-primary"}
                        disabled={!verifyAction || (verifyAction === "Rejected" && !verifyReason.trim())}
                        onClick={() => verifySeller(app.id, verifyAction, verifyReason)}
                      >
                        Confirm {verifyAction ? verifyAction : "Decision"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {openModal?.type === "profile_view" && (() => {
              const app = sellerApps.find((a) => a.id === openModal.id);
              if (!app) return null;
              return (
                <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setOpenModal(null)}>
                  <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                    <div className="sl-modal-hd">
                      <div>
                        <p className="sl-modal-eyebrow">SELLER PROFILE PREVIEW</p>
                        <h2>{app.businessName || app.name}</h2>
                      </div>
                      <button className="sl-close-btn" onClick={() => setOpenModal(null)}>✕</button>
                    </div>
                    <div className="sl-modal-bd">

                      <div className="sl-card prof-hero-card" style={{ marginBottom: 0 }}>
                        <div
                          className="prof-cover"
                          style={app.cover ? { backgroundImage: `url(${app.cover})` } : { height: 130 }}
                        >
                          {!app.cover && <span className="prof-cover-ph">🏞 Business Cover</span>}
                        </div>
                        <div className="prof-info-row">
                          <div className="prof-avatar">
                            {app.avatar ? (
                              <img src={app.avatar} alt="avatar" />
                            ) : (
                              <span>🏭</span>
                            )}
                          </div>
                          <div className="prof-info">
                            <h2 className="prof-name">
                              {app.businessName}
                              {app.status === "Verified" && <span style={{ marginLeft: 8, color: "#16a34a", fontSize: 18 }}>✓</span>}
                            </h2>
                            <p className="prof-tagline">{app.tagline || app.businessType}</p>
                            <div className="prof-meta">
                              <span>📍 {app.location}</span>
                              <span>📞 {app.phone}</span>
                              <span>✉ {app.email}</span>
                              <span>📋 BR: {app.brNumber}</span>
                            </div>
                          </div>
                        </div>
                        {app.bio && <p className="prof-bio">{app.bio}</p>}
                      </div>

                      <div style={{ background: "#fafcfa", padding: 14, borderRadius: 10, border: "1px solid #edf2ed" }}>
                        <div className="sl-field-row">
                          <div className="sl-field">
                            <label>Warehouse Address</label>
                            <p>{app.warehouseAddress || "Standard yard / Not specified"}</p>
                          </div>
                          <div className="sl-field">
                            <label>Verification Status</label>
                            <span className={`sl-badge ${badgeCls(app.status)}`} style={{ alignSelf: "flex-start", marginTop: 4 }}>
                              {app.status}
                            </span>
                          </div>
                        </div>
                        <div className="sl-field" style={{ marginTop: 8 }}>
                          <label>Attached Credentials</label>
                          <div className="sl-doc-chips">
                            {app.documents.map((d, i) => (
                              <button key={i} type="button" className="sl-doc-chip" onClick={() => setOpenModal({ type: "doc", id: app.id, doc: d })}>
                                📄 {d}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="sl-modal-ft">
                      <button className="sl-btn-ghost" onClick={() => setOpenModal(null)}>Close</button>
                      <button className="sl-btn-primary" onClick={() => {
                        setVerifyAction("");
                        setVerifyReason("");
                        setOpenModal({ type: "verify", id: app.id });
                      }}>
                        Verify / Review Seller →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {openModal?.type === "doc" && (
              <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setOpenModal(null)}>
                <div className="sl-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="sl-modal-hd">
                    <div>
                      <p className="sl-modal-eyebrow">DOCUMENT PREVIEW</p>
                      <h2>{openModal.doc}</h2>
                    </div>
                    <button className="sl-close-btn" onClick={() => setOpenModal(null)}>✕</button>
                  </div>
                  <div className="sl-modal-bd">
                    <div className="sl-empty" style={{ padding: "60px 20px" }}>
                      <span style={{ fontSize: 48 }}>📄</span>
                      <p>Sample document preview</p>
                      <p style={{ color: "#9db5a2", fontSize: "11.5px", marginTop: 6 }}>{sellerApps.find((a) => a.id === openModal.id)?.name} — {openModal.doc}</p>
                      <p style={{ color: "#9db5a2", fontSize: "11.5px", marginTop: 10 }}>Connect backend document storage to view uploaded files.</p>
                    </div>
                  </div>
                  <div className="sl-modal-ft">
                    <button className="sl-btn-ghost" onClick={() => setOpenModal(null)}>Close</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {page === "Announcements" && (
          <>
            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Announcements</p>
                  <p className="sl-card-sub">Send platform-wide announcements to users</p>
                </div>
                <button className="sl-btn-primary" onClick={() => {
                  setEditAnnounce(null);
                  setAnnounceForm({ title: "", message: "", audience: "All", type: "Info", status: "Draft" });
                  setOpenModal({ type: "announcement" });
                }}>Create announcement</button>
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>ID</th><th>TITLE</th><th>AUDIENCE</th><th>TYPE</th><th>STATUS</th><th>SENT</th><th>ACTION</th></tr>
                </thead>
                <tbody>
                  {announcements.map((a) => (
                    <tr key={a.id}>
                      <td><span className="sl-ord-id">{a.id}</span></td>
                      <td>{a.title}</td>
                      <td>{a.audience}</td>
                      <td>{a.type}</td>
                      <td><span className={`sl-badge ${badgeCls(a.status)}`}>{a.status}</span></td>
                      <td>{a.sentDate ? fmtDate(a.sentDate) : "—"}</td>
                      <td>
                        <div className="sl-row-actions">
                          <button className="sl-act-view" onClick={() => {
                            setEditAnnounce(a);
                            setAnnounceForm({ title: a.title, message: a.message, audience: a.audience, type: a.type, status: a.status });
                            setOpenModal({ type: "announcement" });
                          }}>Edit</button>
                          {a.status === "Draft" && (
                            <button className="sl-act-edit" onClick={() => {
                              setAnnouncements((as) => as.map((x) => x.id === a.id ? { ...x, status: "Sent", sentDate: new Date().toISOString().slice(0, 10) } : x));
                              logActivity("Announcement Sent", a.id, `Sent "${a.title}" to ${a.audience}`);
                            }}>Send</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {announcements.length === 0 && (
                    <tr><td colSpan="7"><div className="sl-empty"><span>🔔</span><p>No announcements.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {openModal?.type === "announcement" && (
              <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setOpenModal(null)}>
                <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                  <div className="sl-modal-hd">
                    <div>
                      <p className="sl-modal-eyebrow">{editAnnounce ? "EDIT" : "CREATE"} ANNOUNCEMENT</p>
                      <h2>{editAnnounce ? editAnnounce.title : "New Announcement"}</h2>
                    </div>
                    <button className="sl-close-btn" onClick={() => setOpenModal(null)}>✕</button>
                  </div>
                  <div className="sl-modal-bd">
                    <div className="sl-field">
                      <label>Title</label>
                      <input className="sl-field input" value={announceForm.title} onChange={(e) => setAnnounceForm({ ...announceForm, title: e.target.value })} />
                    </div>
                    <div className="sl-field">
                      <label>Message</label>
                      <textarea className="sl-field input" value={announceForm.message} onChange={(e) => setAnnounceForm({ ...announceForm, message: e.target.value })} />
                    </div>
                    <div className="sl-field-row">
                      <div className="sl-field">
                        <label>Audience</label>
                        <select className="sl-field input" value={announceForm.audience} onChange={(e) => setAnnounceForm({ ...announceForm, audience: e.target.value })}>
                          {announcementAudiences.map((au) => <option key={au} value={au}>{au}</option>)}
                        </select>
                      </div>
                      <div className="sl-field">
                        <label>Type</label>
                        <select className="sl-field input" value={announceForm.type} onChange={(e) => setAnnounceForm({ ...announceForm, type: e.target.value })}>
                          {announcementTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="sl-field-row">
                      <div className="sl-field">
                        <label>Status</label>
                        <select className="sl-field input" value={announceForm.status} onChange={(e) => setAnnounceForm({ ...announceForm, status: e.target.value })}>
                          <option value="Draft">Draft</option>
                          <option value="Sent">Sent</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="sl-modal-ft">
                    <button className="sl-btn-ghost" onClick={() => setOpenModal(null)}>Cancel</button>
                    <button className="sl-btn-primary" disabled={!announceForm.title || !announceForm.message} onClick={saveAnnouncement}>
                      {editAnnounce ? "Update" : "Create"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {page === "Promotions" && (
          <>
            <div className="sl-card" style={{ marginBottom: 20 }}>
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">📤 Quick Upload Promotion Banner</p>
                  <p className="sl-card-sub">Directly upload your promotional banner image — no text typing required</p>
                </div>
              </div>
              <div style={{ padding: "18px 22px" }}>
                <DirectImagePicker
                  value={ !editPromo ? promoForm.image : "" }
                  onChange={(val) => {
                    setEditPromo(null);
                    setPromoForm({ image: val, status: "Active" });
                  }}
                  shape="banner"
                  placeholder="🖼️ Click Here to Select & Upload Promotion Banner Image (JPG, PNG, WEBP)"
                  label="Select Banner Image"
                />
                {!editPromo && promoForm.image && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12.5, color: "#195230", fontWeight: 700 }}>
                      ✓ Banner image selected and ready to publish on Marketplace
                    </span>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button
                        type="button"
                        className="sl-btn-ghost"
                        onClick={() => setPromoForm({ image: "", status: "Active" })}
                      >
                        Clear Image
                      </button>
                      <button
                        type="button"
                        className="sl-btn-primary"
                        onClick={savePromotion}
                      >
                        🚀 Publish Banner Now
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="sl-card">
              <div className="sl-card-hd">
                <div>
                  <p className="sl-card-title">Promotions &amp; Banners ({promotions.length})</p>
                  <p className="sl-card-sub">Manage uploaded promotional banners shown on the Marketplace</p>
                </div>
                <button className="sl-btn-primary" onClick={() => {
                  setEditPromo(null);
                  setPromoForm({ image: "", status: "Active" });
                  setOpenModal({ type: "promotion" });
                }}>+ Upload Banner</button>
              </div>
              <table className="sl-table">
                <thead>
                  <tr><th>ID</th><th>BANNER IMAGE</th><th>UPLOADED DATE</th><th>STATUS</th><th>ACTION</th></tr>
                </thead>
                <tbody>
                  {promotions.map((p) => (
                    <tr key={p.id}>
                      <td><span className="sl-ord-id">{p.id}</span></td>
                      <td>
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.id}
                            style={{ width: 220, height: 68, objectFit: "cover", borderRadius: 10, border: "1px solid #d5e6d9", display: "block" }}
                          />
                        ) : (
                          <span className="sl-promo-thumb">📷</span>
                        )}
                      </td>
                      <td>{p.startDate ? fmtDate(p.startDate) : "—"}</td>
                      <td><span className={`sl-badge ${badgeCls(p.status)}`}>{p.status}</span></td>
                      <td>
                        <div className="sl-row-actions">
                          <button className="sl-act-view" onClick={() => {
                            setEditPromo(p);
                            setPromoForm({ image: p.image || "", status: p.status || "Active" });
                            setOpenModal({ type: "promotion" });
                          }}>Replace Banner</button>
                          <button
                            className="sl-act-edit"
                            onClick={() => {
                              const nextStatus = p.status === "Active" ? "Expired" : "Active";
                              const updated = promotions.map((x) => x.id === p.id ? { ...x, status: nextStatus } : x);
                              setPromotions(updated);
                              saveMarketplacePromotions(updated);
                              logActivity("Promotion Status Changed", p.id, `Marked banner as ${nextStatus}`);
                            }}
                          >
                            {p.status === "Active" ? "Hide" : "Activate"}
                          </button>
                          <button className="sl-act-del" onClick={() => {
                            const updated = promotions.filter((x) => x.id !== p.id);
                            setPromotions(updated);
                            saveMarketplacePromotions(updated);
                            logActivity("Promotion Deleted", p.id, `Removed banner ${p.id}`);
                          }}>Remove</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {promotions.length === 0 && (
                    <tr><td colSpan="5"><div className="sl-empty"><span>🎯</span><p>No promotion banners uploaded yet.</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {openModal?.type === "promotion" && (
              <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setOpenModal(null)}>
                <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                  <div className="sl-modal-hd">
                    <div>
                      <p className="sl-modal-eyebrow">{editPromo ? `REPLACE BANNER · ${editPromo.id}` : "DIRECT BANNER UPLOAD"}</p>
                      <h2>{editPromo ? "Replace Promotion Banner" : "Upload Promotion Banner"}</h2>
                    </div>
                    <button className="sl-close-btn" onClick={() => setOpenModal(null)}>✕</button>
                  </div>
                  <div className="sl-modal-bd">
                    <div className="sl-field">
                      <label>Promotion Banner Image *</label>
                      <DirectImagePicker
                        value={promoForm.image}
                        onChange={(val) => setPromoForm({ ...promoForm, image: val })}
                        shape="banner"
                        placeholder="🎯 Click to Upload Banner Image"
                        label="Choose Banner Image"
                      />
                      <small style={{ color: "#8da995", marginTop: 6, display: "block" }}>
                        Select your designed banner image directly from your device (JPG, PNG, WEBP). No extra text required.
                      </small>
                    </div>
                    {editPromo && (
                      <div className="sl-field" style={{ marginTop: 12 }}>
                        <label>Banner Status</label>
                        <select
                          className="sl-field input"
                          value={promoForm.status}
                          onChange={(e) => setPromoForm({ ...promoForm, status: e.target.value })}
                        >
                          <option value="Active">Active (Visible on Marketplace)</option>
                          <option value="Expired">Hidden / Expired</option>
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="sl-modal-ft">
                    <button className="sl-btn-ghost" onClick={() => setOpenModal(null)}>Cancel</button>
                    <button className="sl-btn-primary" disabled={!promoForm.image} onClick={savePromotion}>
                      {editPromo ? "Update Banner" : "Upload & Publish Banner"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {page === "ActivityLog" && (
          <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Activity Log</p>
                <p className="sl-card-sub">Admin action timeline for accountability</p>
              </div>
            </div>
            <div className="sl-ord-ctrl">
              <input className="sl-search" placeholder="Search activity…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="ad-timeline">
              {activityLogs.filter((l) =>
                `${l.admin} ${l.action} ${l.target} ${l.details}`.toLowerCase().includes(search.toLowerCase())
              ).map((l) => (
                <div key={l.id} className="ad-timeline-item">
                  <span className="ad-dot" />
                  <div>
                    <p style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600, color: "#0f1f14" }}>
                      <span>{l.action}</span>
                      <span style={{ fontWeight: 500, fontSize: 11, color: "#9db5a2" }}>{l.timestamp}</span>
                    </p>
                    <p style={{ fontSize: 12.5, color: "#2a3e2e", margin: "2px 0 0" }}>{l.target} — {l.details}</p>
                    <p style={{ fontSize: 11, color: "#6a8a72", marginTop: 2 }}>By {l.admin}</p>
                  </div>
                </div>
              ))}
              {activityLogs.filter((l) =>
                `${l.admin} ${l.action} ${l.target} ${l.details}`.toLowerCase().includes(search.toLowerCase())
              ).length === 0 && (
                <div className="sl-empty" style={{ padding: "40px 20px" }}><span>📜</span><p>No activity recorded.</p></div>
              )}
            </div>
          </div>
        )}

        {page === "Settings" && (
          <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Platform Settings</p>
                <p className="sl-card-sub">Manage Revalora.lk configuration</p>
              </div>
            </div>
            <div className="sl-field">
              <label>Platform Brand Logo (Direct Photo Upload)</label>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <DirectImagePicker
                  value={settings.platformLogo}
                  onChange={(val) => updateSetting("platformLogo", val)}
                  shape="square"
                  placeholder="🏷️"
                  label="Upload Logo"
                />
                <div style={{ fontSize: 12, color: "#6a8a72" }}>
                  <p style={{ margin: "0 0 4px", fontWeight: 600, color: "#0f1f14" }}>Direct Platform Logo Upload</p>
                  <small>Upload platform brand logo directly from your device (PNG, SVG, JPG, WEBP). No external URL needed.</small>
                </div>
              </div>
            </div>

            <div className="sl-field-row">
              <div className="sl-field">
                <label>Platform name</label>
                <input className="sl-field input" value={settings.platformName} onChange={(e) => updateSetting("platformName", e.target.value)} />
              </div>
              <div className="sl-field">
                <label>Commission rate (%)</label>
                <input className="sl-field input" type="number" value={settings.commissionRate} onChange={(e) => updateSetting("commissionRate", Number(e.target.value) || 0)} />
              </div>
            </div>
            <div className="sl-field">
              <label>Delivery fee (Rs.)</label>
              <input className="sl-field input" type="number" value={settings.deliveryFee} onChange={(e) => updateSetting("deliveryFee", Number(e.target.value) || 0)} />
            </div>
            <div className="sl-field">
              <label>Maintenance mode</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <label className="ad-switch">
                  <input type="checkbox" checked={settings.maintenanceMode} onChange={() => updateSetting("maintenanceMode", !settings.maintenanceMode)} />
                  <span className="ad-slider" />
                </label>
                <span style={{ fontSize: 12.5, color: "#2a3e2e" }}>{settings.maintenanceMode ? "Enabled" : "Disabled"}</span>
              </div>
              <p className="sl-field" style={{ marginTop: 6, fontSize: 11, color: "#9db5a2", textTransform: "none", fontWeight: 400 }}>When enabled, the marketplace shows a maintenance notice to visitors.</p>
            </div>
            <div className="sl-field">
              <label>Featured materials</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {products.map((p) => (
                  <button key={p.id} className={`sl-tab${settings.featuredMaterials.includes(p.id) ? " sl-tab-on" : ""}`} onClick={() => {
                    updateSetting("featuredMaterials", settings.featuredMaterials.includes(p.id)
                      ? settings.featuredMaterials.filter((x) => x !== p.id)
                      : [...settings.featuredMaterials, p.id]);
                  }}>
                    {p.name}
                  </button>
                ))}
                {products.length === 0 && <span style={{ fontSize: 12, color: "#9db5a2" }}>No materials available yet.</span>}
              </div>
              <p className="sl-field" style={{ marginTop: 6, fontSize: 11, color: "#9db5a2", textTransform: "none", fontWeight: 400 }}>Select listings to feature on the homepage.</p>
            </div>
            <div style={{ marginTop: 20 }}>
              <button className="sl-btn-primary" onClick={() => {
                saveSettings(settings);
                logActivity("Settings Updated", "Platform", `Commission ${settings.commissionRate}%, maintenance ${settings.maintenanceMode ? "on" : "off"}`);
              }}>Save settings</button>
            </div>
          </div>
        )}

        {page === "Analytics" && (
          <>
            <div className="sl-stats sl-stats-4">
              <div className="sl-stat sl-stat-green-bg">
                <p className="sl-stat-lbl">TOTAL REVENUE</p>
                <p className="sl-stat-num">{money(totalRevenue)}</p>
                <p className="sl-stat-sub">Completed payments</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">COMMISSION</p>
                <p className="sl-stat-num">{money(totalCommission)}</p>
                <p className="sl-stat-sub">Platform earnings</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">PENDING</p>
                <p className="sl-stat-num sl-stat-warn">{money(pendingPayouts)}</p>
                <p className="sl-stat-sub">Unsettled payouts</p>
              </div>
              <div className="sl-stat">
                <p className="sl-stat-lbl">ACTIVE SELLERS</p>
                <p className="sl-stat-num">{sellerApps.filter((a) => a.status === "Verified").length}</p>
                <p className="sl-stat-sub">Verified sellers</p>
              </div>
            </div>

            <div className="an-charts-row">
              <div className="an-chart-card an-chart-wide">
                <div className="an-chart-wrap">
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: "#9db5a2", marginBottom: 10 }}>Orders per month</div>
                  <svg className="an-chart-svg" viewBox="0 0 340 100" preserveAspectRatio="none">
                    <polyline points="20,70 90,40 160,60 230,25 300,50" fill="none" stroke="#1e5438" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div className="an-x-labels" style={{ marginTop: 8 }}>
                    <span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span>
                  </div>
                </div>
              </div>
              <div className="an-chart-card an-chart-wide">
                <div className="an-chart-wrap">
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: "#9db5a2", marginBottom: 10 }}>Revenue by category</div>
                  <div style={{ position: "relative", width: 100, height: 100, margin: "0 auto 12px" }}>
                    <svg className="an-donut-svg" width="100" height="100" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="35" className="ad-donut-bg" />
                      <circle cx="50" cy="50" r="35" className="ad-donut-ring" style={{ strokeDasharray: "110 220" }} />
                    </svg>
                    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: "#0f1f14" }}>{money(totalRevenue)}</span>
                      <span style={{ fontSize: 10, color: "#9db5a2" }}>Total revenue</span>
                    </div>
                  </div>
                  <div className="an-legend">
                    <span><span className="an-dot" style={{ background: "#1e5438" }} /></span>Plastic
                    <span style={{ marginLeft: 12 }}><span className="an-dot" style={{ background: "#3d9060" }} /></span>Paper
                    <span style={{ marginLeft: 12 }}><span className="an-dot" style={{ background: "#6a8a72" }} /></span>Other
                  </div>
                </div>
              </div>
            </div>

            <div className="an-chart-card" style={{ marginTop: 16 }}>
              <div className="an-chart-wrap" style={{ paddingTop: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: "#9db5a2", marginBottom: 10 }}>Top sellers</div>
                <div className="an-bar-list">
                  {(() => {
                    const countsBySeller = {};
                    orders.forEach((o) => {
                      const sName = o.seller || "Seller";
                      countsBySeller[sName] = (countsBySeller[sName] || 0) + 1;
                    });
                    const topList = Object.entries(countsBySeller)
                      .map(([name, count]) => ({ name, orders: count }))
                      .sort((a, b) => b.orders - a.orders)
                      .slice(0, 5);
                    const maxOrd = Math.max(1, ...topList.map((x) => x.orders));
                    if (topList.length === 0) {
                      return <div className="sl-empty" style={{ padding: "18px 0" }}><span>📊</span><p>No seller order data yet.</p></div>;
                    }
                    return topList.map((s, i) => {
                      const pct = Math.round((s.orders / maxOrd) * 100);
                      return (
                        <div key={s.name} className="an-bar-row">
                          <span className="an-bar-rank">#{i + 1}</span>
                          <span className="an-bar-label">{s.name}</span>
                          <div className="an-bar-track"><div className="an-bar-fill" style={{ width: `${pct}%`, background: pct > 50 ? "#1e5438" : pct > 30 ? "#3d9060" : "#bdd8c4" }} /></div>
                          <span className="an-bar-val">{s.orders}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </>
        )}

        {page === "Support" && (
          <>
            <div className="sl-card">
            <div className="sl-card-hd">
              <div>
                <p className="sl-card-title">Support Desk</p>
                <p className="sl-card-sub">Manage user support tickets</p>
              </div>
            </div>
            <div className="sl-ord-ctrl">
              <input className="sl-search" placeholder="Search tickets…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <table className="sl-table">
              <thead>
                <tr><th>ID</th><th>USER</th><th>SUBJECT</th><th>PRIORITY</th><th>STATUS</th><th>ASSIGNED</th><th>ACTION</th></tr>
              </thead>
              <tbody>
                {filteredTickets.map((t) => (
                  <tr key={t.id}>
                    <td><span className="sl-ord-id">{t.id}</span></td>
                    <td>
                      <p className="sl-buyer-name">{t.user}</p>
                      <p className="sl-mat-cat">
                        {t.userRole ? `${t.userRole === "Seller" ? "🏭 Seller" : "🛒 Buyer"}` : "User"}
                        {t.userEmail ? ` · ${t.userEmail}` : ""}
                      </p>
                    </td>
                    <td>
                      <p className="sl-mat-name">{t.subject}</p>
                      {t.category && <p className="sl-mat-cat">{t.category}</p>}
                    </td>
                    <td><span className={`sl-badge ${badgeCls(t.priority)}`}>{t.priority}</span></td>
                    <td><span className={`sl-badge ${badgeCls(t.status)}`}>{t.status}</span></td>
                    <td>{t.assignedTo}</td>
                    <td>
                      <div className="sl-row-actions">
                        <button className="sl-act-view" onClick={() => setSupportReply({ ...t, text: "" })}>💬 Open Chat ({(t.replies || []).length})</button>
                        <select className="sl-field input" style={{ padding: "4px 8px", fontSize: 11 }} value={t.status} onChange={(e) => updateTicket(t.id, e.target.value, t.assignedTo)}>
                          {ticketStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredTickets.length === 0 && (
                  <tr><td colSpan="7"><div className="sl-empty"><span>🎧</span><p>No support tickets.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>

          {supportReply && (
            <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setSupportReply(null)}>
              <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
                <div className="sl-modal-hd">
                  <div>
                    <p className="sl-modal-eyebrow">LIVE SUPPORT CHAT · TICKET #{supportReply.id}</p>
                    <h2>{supportReply.subject}</h2>
                  </div>
                  <button className="sl-close-btn" onClick={() => setSupportReply(null)}>✕</button>
                </div>
                <div className="sl-modal-bd">
                  <div style={{ marginBottom: 14, background: "#f4f9f5", padding: "12px 14px", borderRadius: 10, border: "1px solid #d5e6d9" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <p style={{ fontWeight: 800, color: "#0f1f14", margin: 0, fontSize: 14 }}>
                          {supportReply.user}{" "}
                          <span className="sl-badge badge-completed" style={{ marginLeft: 6, fontSize: 10.5 }}>
                            {supportReply.userRole || "User"}
                          </span>
                        </p>
                        <p style={{ color: "#5e7a65", fontSize: 11.5, margin: "3px 0 0" }}>
                          {supportReply.userEmail ? `${supportReply.userEmail} · ` : ""}
                          {supportReply.category || "General Inquiry"} · Created {supportReply.createdDate}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <span className={`sl-badge ${badgeCls(supportReply.priority)}`}>{supportReply.priority}</span>
                        <span className={`sl-badge ${badgeCls(supportReply.status)}`}>{supportReply.status}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                    <select className="sl-field input" style={{ width: 140 }} value={supportReply.status} onChange={(e) => updateTicket(supportReply.id, e.target.value, supportReply.assignedTo)}>
                      {ticketStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input className="sl-field input" placeholder="Assign to…" value={assignTo} onChange={(e) => setAssignTo(e.target.value)} />
                    <button className="sl-btn-ghost" onClick={() => updateTicket(supportReply.id, supportReply.status, assignTo || supportReply.assignedTo)}>Assign</button>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "#3d9060", marginBottom: 8 }}>
                    Conversation History
                  </div>
                  <div
                    style={{
                      maxHeight: 280,
                      overflowY: "auto",
                      background: "#f8fbf9",
                      border: "1px solid #dcebe0",
                      borderRadius: 12,
                      padding: 14,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      marginBottom: 12,
                    }}
                  >
                    {(supportReply.replies && supportReply.replies.length > 0
                      ? supportReply.replies
                      : [
                          {
                            author: supportReply.user,
                            senderRole: "user",
                            message: supportReply.message,
                            date: supportReply.createdDate,
                          },
                        ]
                    ).map((r, i) => {
                      const isAdminMsg =
                        r.senderRole === "admin" ||
                        String(r.author || "").toLowerCase().includes("admin");
                      return (
                        <div
                          key={i}
                          style={{
                            alignSelf: isAdminMsg ? "flex-end" : "flex-start",
                            maxWidth: "80%",
                            background: isAdminMsg ? "#1b5e38" : "#ffffff",
                            color: isAdminMsg ? "#ffffff" : "#122417",
                            border: isAdminMsg ? "none" : "1.5px solid #cde2d2",
                            borderRadius: isAdminMsg ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
                            padding: "10px 14px",
                          }}
                        >
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              marginBottom: 3,
                              color: isAdminMsg ? "#bbf7d0" : "#1b5e38",
                            }}
                          >
                            {isAdminMsg ? "🛡️ You (Admin Support)" : `👤 ${r.author}`}
                          </div>
                          <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                            {r.message}
                          </p>
                          <p
                            style={{
                              fontSize: 10,
                              color: isAdminMsg ? "#dcfce7" : "#7a9481",
                              margin: "4px 0 0",
                              textAlign: "right",
                            }}
                          >
                            {r.date}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <div className="sl-field">
                    <textarea
                      className="sl-field input"
                      rows={2}
                      placeholder="Type your reply to the user…"
                      value={supportReply?.text ?? ""}
                      onChange={(e) => setSupportReply({ ...supportReply, text: e.target.value })}
                    />
                  </div>
                </div>
                <div className="sl-modal-ft">
                  <button className="sl-btn-ghost" onClick={() => setSupportReply(null)}>Close</button>
                  <button className="sl-btn-primary" disabled={!supportReply?.text?.trim()} onClick={() => {
                    addReply(supportReply.id, supportReply.text);
                    logActivity("Support Reply", supportReply.id, "Replied to support ticket");
                  }}>Send reply</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {processPayoutModal && (
        <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setProcessPayoutModal(null)}>
          <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">MANUAL ADMIN PAYOUT SETTLEMENT · {processPayoutModal.req.id}</p>
                <h2>Process Seller Payout Request</h2>
              </div>
              <button className="sl-close-btn" onClick={() => setProcessPayoutModal(null)}>✕</button>
            </div>
            <div className="sl-modal-bd">
              <div style={{ background: "#f2f9f4", border: "1.5px solid #cce3d2", borderRadius: 12, padding: "14px 16px", marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 800, color: "#3d9060", letterSpacing: "0.06em" }}>
                      SELLER REQUESTING PAYOUT
                    </p>
                    <p style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 800, color: "#122417" }}>
                      {processPayoutModal.req.sellerName || processPayoutModal.req.accountHolder || "Seller"}
                    </p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#5e7a65" }}>
                      Requested on {processPayoutModal.req.date}
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: "#5e7a65" }}>NET PAYOUT AMOUNT (97%)</p>
                    <p style={{ margin: "2px 0 0", fontSize: 22, fontWeight: 800, color: "#195230" }}>
                      Rs. {Number(processPayoutModal.req.amount).toLocaleString()}
                    </p>
                    <span style={{ fontSize: 11, color: "#b85c00", fontWeight: 700 }}>✓ 3% Website Fee Already Deducted</span>
                  </div>
                </div>

                <hr style={{ border: "none", borderTop: "1px dashed #cce3d2", margin: "12px 0" }} />

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10, fontSize: 12 }}>
                  {processPayoutModal.req.payoutMethod === "wallet" ? (
                    <>
                      <div>
                        <span style={{ color: "#6b8271", display: "block", fontSize: 11 }}>Destination Wallet</span>
                        <strong style={{ color: "#122417" }}>{processPayoutModal.req.method}</strong>
                      </div>
                      <div>
                        <span style={{ color: "#6b8271", display: "block", fontSize: 11 }}>Wallet ID / Mobile</span>
                        <strong style={{ color: "#195230" }}>{processPayoutModal.req.walletId}</strong>
                      </div>
                      <div>
                        <span style={{ color: "#6b8271", display: "block", fontSize: 11 }}>Account Holder</span>
                        <strong style={{ color: "#122417" }}>{processPayoutModal.req.accountHolder || "-"}</strong>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span style={{ color: "#6b8271", display: "block", fontSize: 11 }}>Bank &amp; Branch</span>
                        <strong style={{ color: "#122417" }}>
                          {processPayoutModal.req.bankName || processPayoutModal.req.method} — {processPayoutModal.req.branchName || "Main Branch"}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: "#6b8271", display: "block", fontSize: 11 }}>Account Number</span>
                        <strong style={{ color: "#195230", fontSize: 13 }}>{processPayoutModal.req.accountNumber || "-"}</strong>
                      </div>
                      <div>
                        <span style={{ color: "#6b8271", display: "block", fontSize: 11 }}>Account Holder Name</span>
                        <strong style={{ color: "#122417" }}>{processPayoutModal.req.accountHolder || "Seller"}</strong>
                      </div>
                    </>
                  )}
                </div>

                {processPayoutModal.req.sellerNote && (
                  <div style={{ marginTop: 10, background: "#fff8e5", border: "1px solid #f0d58c", padding: "8px 12px", borderRadius: 8, fontSize: 12, color: "#7a5900" }}>
                    <strong>Seller Note:</strong> “{processPayoutModal.req.sellerNote}”
                  </div>
                )}
              </div>

              <div className="sl-form-row">
                <div className="sl-field">
                  <label>Payout Decision / Status</label>
                  <select
                    className="sl-field input"
                    value={processPayoutModal.status}
                    onChange={(e) => setProcessPayoutModal({ ...processPayoutModal, status: e.target.value })}
                  >
                    <option value="Paid">✓ Mark as Paid (Manual Transfer Completed)</option>
                    <option value="Processing">🔄 Processing (Bank Transfer Initiated)</option>
                    <option value="Rejected">✕ Reject Request (Return Funds to Seller Balance)</option>
                  </select>
                </div>

                <div className="sl-field">
                  <label>Admin Manual Transfer Channel</label>
                  <select
                    className="sl-field input"
                    value={processPayoutModal.adminTransferMethod}
                    onChange={(e) => setProcessPayoutModal({ ...processPayoutModal, adminTransferMethod: e.target.value })}
                    disabled={processPayoutModal.status === "Rejected"}
                  >
                    <option value="Online Bank Transfer (CEFT)">Online Bank Transfer (CEFT)</option>
                    <option value="SLIPS Interbank Transfer">SLIPS Interbank Transfer</option>
                    <option value="Sampath Vishwa Corporate">Sampath Vishwa Corporate</option>
                    <option value="PayHere Merchant Payout">PayHere Merchant Payout</option>
                    <option value="Sampath Pay / Wallet Transfer">Sampath Pay / Wallet Transfer</option>
                    <option value="Manual Bank Deposit Slip">Manual Bank Deposit Slip</option>
                  </select>
                </div>
              </div>

              <div className="sl-field" style={{ marginTop: 12 }}>
                <label>Bank Transfer Reference / CEFT Slip Number</label>
                <input
                  className="sl-field input"
                  placeholder="e.g., CEFT-20261103-88341"
                  value={processPayoutModal.reference}
                  onChange={(e) => setProcessPayoutModal({ ...processPayoutModal, reference: e.target.value })}
                  disabled={processPayoutModal.status === "Rejected"}
                />
              </div>

              <div className="sl-field" style={{ marginTop: 12 }}>
                <label>Admin Settlement Note (Visible to Seller)</label>
                <textarea
                  className="sl-field input"
                  rows={2}
                  placeholder="Enter transfer confirmation note or rejection reason for the seller…"
                  value={processPayoutModal.adminNote}
                  onChange={(e) => setProcessPayoutModal({ ...processPayoutModal, adminNote: e.target.value })}
                />
              </div>
            </div>
            <div className="sl-modal-ft">
              <button className="sl-btn-ghost" onClick={() => setProcessPayoutModal(null)}>Cancel</button>
              <button className="sl-btn-primary" onClick={handleConfirmManualPayout}>
                {processPayoutModal.status === "Paid"
                  ? `💸 Confirm Manual Payment (Rs. ${Number(processPayoutModal.req.amount).toLocaleString()})`
                  : processPayoutModal.status === "Processing"
                  ? "🔄 Save as Processing"
                  : "✕ Reject Payout Request"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddAdminModal && (
        <div className="sl-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowAddAdminModal(false); }}>
          <div className="sl-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">ADMIN MANAGEMENT</p>
                <h2>➕ Add New Administrator</h2>
              </div>
              <button className="sl-close-btn" onClick={() => setShowAddAdminModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddAdminSubmit} className="sl-modal-bd">
              {adminFormErr && (
                <div style={{ background: "#fef2f2", color: "#b91c1c", padding: "8px 12px", borderRadius: 6, fontSize: 12.5, marginBottom: 14 }}>
                  ⚠️ {adminFormErr}
                </div>
              )}

              <div className="sl-field">
                <label>Admin Full Name *</label>
                <input
                  className="sl-field input"
                  required
                  placeholder="e.g. Kasun Perera"
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                />
              </div>

              <div className="sl-field">
                <label>Admin Email Address *</label>
                <input
                  type="email"
                  className="sl-field input"
                  required
                  placeholder="e.g. kasun.admin@revalora.lk"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                />
              </div>

              <div className="sl-field">
                <label>Password * (min 6 characters)</label>
                <input
                  type="password"
                  className="sl-field input"
                  required
                  placeholder="••••••••"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                />
              </div>

              <div className="sl-field-row">
                <div className="sl-field">
                  <label>Phone Number</label>
                  <input
                    className="sl-field input"
                    placeholder="+94 77 123 4567"
                    value={adminForm.phone}
                    onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  />
                </div>
                <div className="sl-field">
                  <label>District</label>
                  <select
                    className="sl-field input"
                    value={adminForm.district}
                    onChange={(e) => setAdminForm({ ...adminForm, district: e.target.value })}
                  >
                    {["Colombo", "Gampaha", "Kalutara", "Kandy", "Kurunegala", "Galle"].map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ background: "#f8fafc", border: "1px dashed #cbd5e1", borderRadius: 6, padding: "10px 12px", margin: "14px 0", fontSize: 11.5, color: "#64748b", lineHeight: 1.5 }}>
                🛡️ <strong>Privilege Notice:</strong> The new administrator will have operational access to manage materials, orders, disputes, and buyer/seller profiles, but <strong>cannot delete the Super Admin</strong> or create other admins.
              </div>

              <div className="sl-modal-actions">
                <button type="button" className="sl-btn-ghost" onClick={() => setShowAddAdminModal(false)}>Cancel</button>
                <button type="submit" className="sl-btn-primary">Create Admin Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
