import { useState, useEffect, useRef } from "react";
import {
  getUserSupportTickets,
  createSupportTicket,
  appendSupportChatReply,
  getCurrentUser,
} from "./marketplaceData";

const SUPPORT_CATEGORIES = [
  "General Inquiry",
  "Order & Delivery Issue",
  "Payout / Bank Settlement",
  "Account & Verification",
  "Material Listing Review",
  "Technical Support",
];

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

function badgeClass(status) {
  return (
    {
      Open: "badge-processing",
      "In Progress": "badge-pending",
      Closed: "badge-completed",
      Low: "badge-pending",
      Medium: "badge-processing",
      High: "badge-cancelled",
      Urgent: "badge-cancelled",
    }[status] || "badge-pending"
  );
}

export default function SupportCenterView({ roleLabel = "Buyer" }) {
  const [tickets, setTickets] = useState(() => getUserSupportTickets());
  const [selectedId, setSelectedId] = useState(() => {
    const initial = getUserSupportTickets();
    return initial[0]?.id || null;
  });
  const [showNewModal, setShowNewModal] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({
    category: "General Inquiry",
    priority: "Medium",
    subject: "",
    message: "",
  });
  const chatEndRef = useRef(null);

  useEffect(() => {
    function syncTickets() {
      const updated = getUserSupportTickets();
      setTickets(updated);
      setSelectedId((prev) => {
        if (prev && updated.some((t) => t.id === prev)) return prev;
        return updated[0]?.id || null;
      });
    }
    window.addEventListener("storage", syncTickets);
    window.addEventListener("revalora_support_updated", syncTickets);
    return () => {
      window.removeEventListener("storage", syncTickets);
      window.removeEventListener("revalora_support_updated", syncTickets);
    };
  }, []);

  const activeTicket = tickets.find((t) => t.id === selectedId) || tickets[0] || null;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeTicket?.id, activeTicket?.replies?.length]);

  function handleCreateTicket(e) {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    const created = createSupportTicket(form);
    const updated = getUserSupportTickets();
    setTickets(updated);
    setSelectedId(created.id);
    setForm({
      category: "General Inquiry",
      priority: "Medium",
      subject: "",
      message: "",
    });
    setShowNewModal(false);
    setToast(`Support chat #${created.id} sent to Admin Support Desk!`);
    setTimeout(() => setToast(""), 4000);
  }

  function handleSendReply(e) {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    const u = getCurrentUser() || {};
    const senderRole = String(u.role || roleLabel).toLowerCase();
    appendSupportChatReply(activeTicket.id, replyText, senderRole);
    setReplyText("");
    setTickets(getUserSupportTickets());
  }

  const openCount = tickets.filter((t) => t.status !== "Closed").length;
  const adminRepliesCount = tickets.reduce(
    (sum, t) =>
      sum +
      (t.replies || []).filter(
        (r) => r.senderRole === "admin" || String(r.author || "").toLowerCase().includes("admin")
      ).length,
    0
  );

  return (
    <div>
      {toast && (
        <div
          style={{
            background: "#e3f5e8",
            border: "1.5px solid #2d7a47",
            color: "#195230",
            padding: "12px 18px",
            borderRadius: 12,
            fontWeight: 700,
            fontSize: 13,
            marginBottom: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>✓ {toast}</span>
          <button
            type="button"
            onClick={() => setToast("")}
            style={{ background: "none", border: "none", color: "#195230", cursor: "pointer", fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      <div className="sl-stats sl-stats-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <div className="sl-stat sl-stat-green-bg">
          <p className="sl-stat-lbl">TOTAL SUPPORT CHATS</p>
          <p className="sl-stat-num">{tickets.length}</p>
          <p className="sl-stat-sub">Direct threads with Admin</p>
        </div>
        <div className="sl-stat">
          <p className="sl-stat-lbl">ACTIVE CONVERSATIONS</p>
          <p className="sl-stat-num sl-stat-warn">{openCount}</p>
          <p className="sl-stat-sub">Open or In Progress</p>
        </div>
        <div className="sl-stat">
          <p className="sl-stat-lbl">ADMIN REPLIES</p>
          <p className="sl-stat-num">{adminRepliesCount}</p>
          <p className="sl-stat-sub">Responses from Support Desk</p>
        </div>
      </div>

      <div className="sl-card" style={{ padding: 0, overflow: "hidden" }}>
        <div
          className="sl-card-hd"
          style={{ padding: "18px 22px", borderBottom: "1px solid #e2ece4", marginBottom: 0 }}
        >
          <div>
            <p className="sl-card-title">🎧 Revalora Support Center — Direct Admin Chat</p>
            <p className="sl-card-sub">
              Start a conversation with the Revalora Admin team for help with orders, payouts, verification, or disputes
            </p>
          </div>
          <button type="button" className="sl-btn-primary" onClick={() => setShowNewModal(true)}>
            + New Support Chat
          </button>
        </div>

        {tickets.length === 0 ? (
          <div className="sl-empty" style={{ padding: "48px 24px" }}>
            <span style={{ fontSize: 38 }}>🎧</span>
            <p style={{ fontWeight: 700, color: "#122417", fontSize: 15, marginTop: 8 }}>
              No support conversations yet
            </p>
            <p style={{ color: "#68826f", fontSize: 13, maxWidth: 420, margin: "4px auto 16px" }}>
              Need help from the Revalora Administrator? Click below to start a direct support chat.
            </p>
            <button type="button" className="sl-btn-primary" onClick={() => setShowNewModal(true)}>
              💬 Start Support Chat with Admin
            </button>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(260px, 320px) 1fr",
              minHeight: 470,
            }}
          >
            <div style={{ borderRight: "1px solid #e2ece4", background: "#f8fbf9", overflowY: "auto", maxHeight: 540 }}>
              {tickets.map((t) => {
                const isSelected = activeTicket?.id === t.id;
                const lastReply =
                  t.replies && t.replies.length > 0 ? t.replies[t.replies.length - 1] : null;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    style={{
                      padding: "14px 16px",
                      borderBottom: "1px solid #e6f0e8",
                      cursor: "pointer",
                      background: isSelected ? "#e8f5ec" : "transparent",
                      borderLeft: isSelected ? "4px solid #1b5e38" : "4px solid transparent",
                      transition: "background 0.15s",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <span className="sl-ord-id" style={{ fontSize: 11.5 }}>{t.id}</span>
                      <span className={`sl-badge ${badgeClass(t.status)}`} style={{ fontSize: 10.5, padding: "2px 8px" }}>
                        {t.status}
                      </span>
                    </div>
                    <p style={{ margin: "2px 0 4px", fontWeight: 700, fontSize: 13.5, color: "#122417" }}>
                      {t.subject}
                    </p>
                    <p style={{ margin: 0, fontSize: 11.5, color: "#5e7a65" }}>
                      {t.category || "General Inquiry"} · Priority: <strong>{t.priority}</strong>
                    </p>
                    {lastReply && (
                      <p
                        style={{
                          margin: "6px 0 0",
                          fontSize: 11.5,
                          color: "#6b8271",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {lastReply.senderRole === "admin" ? "🛡️ Admin: " : "You: "}
                        {lastReply.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {activeTicket && (
              <div style={{ display: "flex", flexDirection: "column", height: 540, background: "#ffffff" }}>
                <div
                  style={{
                    padding: "14px 20px",
                    borderBottom: "1px solid #e2ece4",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    background: "#fafdfb",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className="sl-ord-id">{activeTicket.id}</span>
                      <strong style={{ fontSize: 15, color: "#122417" }}>{activeTicket.subject}</strong>
                    </div>
                    <p style={{ margin: "3px 0 0", fontSize: 12, color: "#5e7a65" }}>
                      {activeTicket.category || "General"} · Created {activeTicket.createdDate} · Assigned to{" "}
                      <strong>{activeTicket.assignedTo || "Admin Support Desk"}</strong>
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span className={`sl-badge ${badgeClass(activeTicket.priority)}`}>
                      {activeTicket.priority} Priority
                    </span>
                    <span className={`sl-badge ${badgeClass(activeTicket.status)}`}>
                      {activeTicket.status}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    flex: 1,
                    padding: "18px 20px",
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    background: "#f4f9f5",
                  }}
                >
                  {(activeTicket.replies && activeTicket.replies.length > 0
                    ? activeTicket.replies
                    : [
                        {
                          author: activeTicket.user,
                          senderRole: roleLabel.toLowerCase(),
                          message: activeTicket.message,
                          date: activeTicket.createdDate,
                        },
                      ]
                  ).map((msg, idx) => {
                    const isFromAdmin =
                      msg.senderRole === "admin" ||
                      String(msg.author || "").toLowerCase().includes("admin");
                    return (
                      <div
                        key={idx}
                        style={{
                          alignSelf: isFromAdmin ? "flex-start" : "flex-end",
                          maxWidth: "76%",
                          background: isFromAdmin ? "#ffffff" : "#1b5e38",
                          color: isFromAdmin ? "#122417" : "#ffffff",
                          border: isFromAdmin ? "1.5px solid #cde2d2" : "none",
                          borderRadius: isFromAdmin ? "14px 14px 14px 4px" : "14px 14px 4px 14px",
                          padding: "11px 15px",
                          boxShadow: "0 2px 8px rgba(15, 36, 22, 0.06)",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            marginBottom: 4,
                            color: isFromAdmin ? "#1b5e38" : "#bbf7d0",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <span>{isFromAdmin ? "🛡️ Revalora Admin Support" : `👤 ${msg.author || "You"}`}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                          {msg.message}
                        </p>
                        <div
                          style={{
                            fontSize: 10.5,
                            marginTop: 5,
                            textAlign: "right",
                            color: isFromAdmin ? "#7a9481" : "#dcfce7",
                          }}
                        >
                          {msg.date}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSendReply}
                  style={{
                    padding: "12px 16px",
                    borderTop: "1px solid #e2ece4",
                    background: "#ffffff",
                    display: "flex",
                    gap: 10,
                    alignItems: "center",
                  }}
                >
                  <input
                    type="text"
                    className="sl-search"
                    style={{ flex: 1, margin: 0, padding: "10px 14px", fontSize: 13.5 }}
                    placeholder="Type a message to Revalora Admin Support…"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="sl-btn-primary"
                    disabled={!replyText.trim()}
                    style={{ padding: "10px 18px" }}
                  >
                    Send →
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {showNewModal && (
        <div className="sl-overlay" onClick={(e) => e.target === e.currentTarget && setShowNewModal(false)}>
          <div className="sl-modal sl-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-hd">
              <div>
                <p className="sl-modal-eyebrow">REVALORA SUPPORT CENTER</p>
                <h2>Start New Support Chat with Admin</h2>
              </div>
              <button type="button" className="sl-close-btn" onClick={() => setShowNewModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className="sl-modal-bd">
                <div className="sl-field-row">
                  <div className="sl-field">
                    <label>Support Category</label>
                    <select
                      className="sl-field input"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {SUPPORT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sl-field">
                    <label>Priority Level</label>
                    <select
                      className="sl-field input"
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="sl-field">
                  <label>Subject / Topic *</label>
                  <input
                    required
                    className="sl-field input"
                    placeholder="e.g. Assistance with Order Dispatch or Payout Verification"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>

                <div className="sl-field">
                  <label>Your Message to Admin *</label>
                  <textarea
                    required
                    rows={4}
                    className="sl-field input"
                    placeholder="Describe your question or issue clearly so our Admin team can assist you..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </div>
              </div>
              <div className="sl-modal-ft">
                <button type="button" className="sl-btn-ghost" onClick={() => setShowNewModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="sl-btn-primary">
                  💬 Start Support Chat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
