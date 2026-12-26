import { useState, useEffect, useRef } from "react";
import "./ChatModal.css";
import { appendBuyerMessageToSellerInbox, isSellerVerified } from "./marketplaceData";

const QUICK_QUESTIONS = [
  "💧 What is the tested moisture %?",
  "⚖️ Can we negotiate price for bulk 10T?",
  "🚚 Is transport / weighbridge included?",
  "📋 Can you send the QC / lab sheet?",
  "📍 Where is the warehouse for pickup?",
];

export default function ChatModal({ material, seller, onClose }) {

  const rawSeller = seller || material?.seller;
  const sellerName =
    typeof rawSeller === "object" && rawSeller !== null
      ? rawSeller.name || "Seller"
      : rawSeller || "Seller";
  const sellerVerified = isSellerVerified(material || rawSeller);

  const materialName = material?.name || "Recycled Recyclable Material";
  const materialPrice = material?.price ? `Rs. ${material.price}/${material.unit || "kg"}` : "Market Rate";
  const chatKey = `revalora_chat_${material?.id || "general"}`;

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(chatKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: "msg-1",
        sender: "seller",
        senderName: sellerName,
        text: `Hello! Thank you for your interest in ${materialName}. All our inventory is quality-checked and stored in our verified warehouse. How can we assist with your procurement?`,
        time: "Just now",
        timestamp: Date.now() - 60000,
      },
    ];
  });

  const [inputVal, setInputVal] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  function saveMessages(newMsgs) {
    setMessages(newMsgs);
    try {
      localStorage.setItem(chatKey, JSON.stringify(newMsgs));
    } catch {}
  }

  function handleSend(textToSend) {
    const text = textToSend || inputVal.trim();
    if (!text) return;

    const userMsg = {
      id: "msg-" + Date.now(),
      sender: "buyer",
      senderName: "You",
      text: text,
      time: "Just now",
      timestamp: Date.now(),
    };

    const updated = [...messages, userMsg];
    saveMessages(updated);
    if (!textToSend) setInputVal("");

    appendBuyerMessageToSellerInbox({
      material,
      buyerName: "Ceylon EcoPack (Buyer)",
      text,
    });

    setIsTyping(true);
    setTimeout(() => {
      let replyText = `Thank you for reaching out! Our logistics and quality team is reviewing your requirement for ${materialName} and will update shortly.`;

      const lower = text.toLowerCase();
      if (lower.includes("moisture")) {
        replyText = `Our current batch of ${materialName} has been tested at < 0.5% moisture with zero PVC contamination. We can provide the CEA test sheet on delivery.`;
      } else if (lower.includes("negotiate") || lower.includes("price") || lower.includes("bulk") || lower.includes("10t")) {
        replyText = `For orders exceeding 10 Metric Tons, we can offer a 5% volume rebate down from our listing price. Would you like us to generate an official quote?`;
      } else if (lower.includes("transport") || lower.includes("weighbridge") || lower.includes("delivery")) {
        replyText = `Yes! We coordinate bulk freight across all 25 districts using verified 10-wheeler lorries. Weighbridge tickets are issued at both loading and offloading yards.`;
      } else if (lower.includes("qc") || lower.includes("lab") || lower.includes("sheet")) {
        replyText = `Certainly! We have ISO & CEA certified lab certificates for this lot. We will email it to your registered procurement account or share on WhatsApp.`;
      } else if (lower.includes("where") || lower.includes("warehouse") || lower.includes("pickup")) {
        replyText = `Our primary storage facility is located in the Western Industrial Zone with 24/7 gate pass access for authorized buyer vehicles.`;
      }

      const sellerReply = {
        id: "msg-" + (Date.now() + 1),
        sender: "seller",
        senderName: sellerName,
        text: replyText,
        time: "Just now",
        timestamp: Date.now(),
      };

      saveMessages([...updated, sellerReply]);
      setIsTyping(false);
    }, 1100);
  }

  function handleWhatsAppRedirect() {
    const message = encodeURIComponent(
      `Hello Revalora & ${sellerName}, I am inquiring about "${materialName}" (${materialPrice}). Please share availability, bulk discount, and delivery schedule.`
    );
    window.open(`https://wa.me/94785233869?text=${message}`, "_blank");
  }

  return (
    <div className="rv-chat-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rv-chat-modal">
        <div className="rv-chat-header">
          <div className="rv-chat-header-info">
            <div className="rv-chat-avatar">
              <span>🏭</span>
              <span className="rv-chat-online-dot" />
            </div>
            <div>
              <div className="rv-chat-title-row">
                <strong className="rv-chat-seller-name">{sellerName}</strong>
                {sellerVerified ? (
                  <span className="rv-chat-verified-badge">✓ Verified Supplier</span>
                ) : (
                  <span
                    style={{
                      background: "rgba(255, 255, 255, 0.16)",
                      color: "#e2e8f0",
                      padding: "2px 8px",
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    Unverified Seller
                  </span>
                )}
              </div>
              <small className="rv-chat-status-text">Usually responds in a few minutes</small>
            </div>
          </div>

          <div className="rv-chat-header-actions">
            <button
              type="button"
              className="rv-chat-wa-btn"
              onClick={handleWhatsAppRedirect}
              title="Continue on WhatsApp"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.299.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.044.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.073.043.419-.101.824z" />
              </svg>
              <span>WhatsApp</span>
            </button>
            <button type="button" className="rv-chat-close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        {material && (
          <div className="rv-chat-context-card">
            <span className="rv-context-icon">♻️</span>
            <div className="rv-context-details">
              <strong>{materialName}</strong>
              <span>Price: {materialPrice} · {material.category || "Recyclable"}</span>
            </div>
            <span className="rv-context-stock">In Stock: {material.stock || material.qty || 1000} {material.unit || "kg"}</span>
          </div>
        )}

        <div className="rv-chat-messages">
          {messages.map((m) => {
            const isBuyer = m.sender === "buyer";
            const safeSender = typeof m.senderName === "object" ? m.senderName?.name || "Supplier" : m.senderName;
            return (
              <div key={m.id} className={`rv-chat-bubble-wrap ${isBuyer ? "buyer" : "seller"}`}>
                <div className="rv-chat-bubble">
                  {!isBuyer && <small className="rv-bubble-sender">{safeSender}</small>}
                  <p>{m.text}</p>
                  <span className="rv-bubble-time">{m.time}</span>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="rv-chat-bubble-wrap seller">
              <div className="rv-chat-bubble rv-typing-indicator">
                <span className="rv-dot" />
                <span className="rv-dot" />
                <span className="rv-dot" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="rv-chat-quick-row">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              className="rv-chat-chip"
              onClick={() => handleSend(q)}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          className="rv-chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="rv-chat-input"
            placeholder="Type your question or offer (e.g. moisture %, price/kg)..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
          />
          <button type="submit" className="rv-chat-send-btn" disabled={!inputVal.trim()}>
            <span>Send</span>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
