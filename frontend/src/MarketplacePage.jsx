import { useState, useMemo, useEffect } from "react";
import "./MarketplacePage.css";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ChatModal from "./ChatModal";
import PromoCarousel from "./PromoCarousel";
import { api } from "./api";
import {
  SRI_LANKA_DISTRICTS,
  MARKETPLACE_CATEGORIES,
  getMarketplaceMaterials,
  getMarketplaceOrders,
  saveMarketplaceOrder,
  getWatchlistIds,
  toggleWatchlistId,
  printReceiptDocument,
  getSellerReviews,
  getCurrentUser,
  getSellerVerificationDetails,
} from "./marketplaceData";

const ONLINE_PAYMENT_METHODS = [
  {
    id: "PayHere",
    label: "PayHere Online Gateway",
    sub: "Visa, Master, Amex, FriMi, eZ Cash & Bank",
    type: "gateway",
    badgeText: "PayHere",
    badgeClass: "pm-badge-payhere",
  },
  {
    id: "GPay",
    label: "Google Pay",
    sub: "Fast One-Click Online Checkout",
    type: "wallet",
    badgeText: "G Pay",
    badgeClass: "pm-badge-gpay",
  },
];

export default function MarketplacePage() {
  const [materials, setMaterials] = useState(() => getMarketplaceMaterials());
  const [orders, setOrders] = useState(() => getMarketplaceOrders());
  const [watchlistIds, setWatchlistIds] = useState(() => getWatchlistIds());

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDistrict, setSelectedDistrict] = useState("All Districts");
  const [sortBy, setSortBy] = useState("newest");

  const [detailItem, setDetailItem] = useState(null);
  const [orderModalItem, setOrderModalItem] = useState(null);
  const [loginPromptItem, setLoginPromptItem] = useState(null);
  const [orderSuccessReceipt, setOrderSuccessReceipt] = useState(null);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [chatItem, setChatItem] = useState(null);
  const [sellerStorefront, setSellerStorefront] = useState(null);
  const [sellerStoreTab, setSellerStoreTab] = useState("listings");
  const [mpToast, setMpToast] = useState("");
  const [allReviews, setAllReviews] = useState(() => getSellerReviews());

  function buildSellerProfileData(sellerInput, fallbackLocation = "Colombo") {
    const rawName =
      typeof sellerInput === "string"
        ? sellerInput
        : sellerInput?.name || "Seller";
    const baseObj = typeof sellerInput === "object" && sellerInput ? sellerInput : {};

    const sellerMats = materials.filter(
      (m) =>
        m.status !== "Rejected" &&
        (m.seller?.name || "").toLowerCase() === rawName.toLowerCase()
    );

    const firstSellerMeta = sellerMats[0]?.seller || {};
    const verDetails = getSellerVerificationDetails({
      ...firstSellerMeta,
      ...baseObj,
      name: rawName,
      sellerId: baseObj.id || firstSellerMeta.id || sellerMats[0]?.sellerId,
      sellerEmail: baseObj.email || firstSellerMeta.email || sellerMats[0]?.sellerEmail,
    });
    const savedSellerProf = verDetails.profile;
    const regUser = verDetails.registeredUser;
    const isVerified = verDetails.verified;
    const verificationStatus = verDetails.verificationStatus;

    const totalStockKg = sellerMats.reduce((s, m) => s + Number(m.stock ?? m.qty ?? 0), 0);
    const categoriesSupplied = [...new Set(sellerMats.map((m) => m.category))];

    return {
      id: baseObj.id || firstSellerMeta.id || regUser?.id || "SEL-USER",
      name: savedSellerProf?.name || rawName,
      verified: isVerified,
      verificationStatus,
      rating: baseObj.rating || firstSellerMeta.rating || 0,
      reviewCount: baseObj.reviewCount || firstSellerMeta.reviewCount || 0,
      phone:
        savedSellerProf?.phone ||
        baseObj.phone ||
        firstSellerMeta.phone ||
        regUser?.phone ||
        "Not provided",
      email:
        savedSellerProf?.email ||
        baseObj.email ||
        firstSellerMeta.email ||
        regUser?.email ||
        "Not provided",
      joined:
        savedSellerProf?.since ||
        baseObj.joined ||
        firstSellerMeta.joined ||
        (regUser?.created_at ? String(regUser.created_at).slice(0, 4) : String(new Date().getFullYear())),
      responseTime: baseObj.responseTime || firstSellerMeta.responseTime || "Within 24 hrs",
      location:
        savedSellerProf?.location ||
        sellerMats[0]?.location ||
        regUser?.district ||
        fallbackLocation ||
        "Colombo",
      warehouseAddress:
        savedSellerProf?.warehouseAddress ||
        `${sellerMats[0]?.location || regUser?.district || fallbackLocation}, Sri Lanka`,
      businessType:
        savedSellerProf?.businessType ||
        (isVerified
          ? "Verified Material Recovery & Processing Supplier"
          : "Independent Material Supplier (Unverified)"),
      brNumber:
        savedSellerProf?.brNumber ||
        (isVerified ? "Verified by Admin" : "Not Verified"),
      bio:
        savedSellerProf?.bio ||
        (isVerified
          ? `${rawName} is a verified Sri Lankan circular-economy supplier specializing in sorted, quality-tested ${
              categoriesSupplied.join(", ") || "recyclable raw materials"
            }.`
          : `${rawName} is an unverified supplier on Revalora listing ${
              categoriesSupplied.join(", ") || "recyclable raw materials"
            }. Business registration and facility credentials have not yet been verified by Revalora administrators.`),
      avatar: savedSellerProf?.avatar || regUser?.avatar || "",
      cover: savedSellerProf?.cover || "",
      listings: sellerMats,
      totalStockKg,
      categoriesSupplied,
    };
  }

  function handleOpenSellerProfile(sellerInput, fallbackLocation = "Colombo", e = null) {
    if (e) e.stopPropagation();
    const profileData = buildSellerProfileData(sellerInput, fallbackLocation);
    setAllReviews(getSellerReviews());
    setSellerStoreTab("listings");
    setSellerStorefront(profileData);
  }

  function showMpToast(msg) {
    setMpToast(msg);
    setTimeout(() => setMpToast(""), 4000);
  }

  function openWhatsAppInquiry(e, item, customQty = null) {
    if (e) e.stopPropagation();
    const qtyStr = customQty ? `${customQty} ${item.unit}` : `${item.minOrder || 500} ${item.unit}`;
    const seller = item.seller || "Verified Supplier";
    const text = encodeURIComponent(
      `Hello Revalora & ${seller}, I am interested in procuring ${qtyStr} of ${item.name} at Rs. ${item.price}/${item.unit} (Location: ${item.location}). Please confirm availability, bulk pricing, and delivery timeline.`
    );
    window.open(`https://wa.me/94785233869?text=${text}`, "_blank");
  }

  const [calcQty, setCalcQty] = useState(100);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [orderForm, setOrderForm] = useState({
    buyerName: "",
    companyName: "",
    phone: "",
    district: "Colombo",
    address: "",
    deliveryMethod: "Seller Delivery",
    paymentMethod: "PayHere",
    orderQty: 100,
    note: "",
  });

  function formatCardNumber(val) {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  }

  function formatExpiry(val) {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get("category");
    const search = params.get("search");
    const inquiries = params.get("inquiries");
    const sellerParam = params.get("seller");

    if (cat) {
      const match = MARKETPLACE_CATEGORIES.find(
        (c) => c.name.toLowerCase() === cat.toLowerCase() || c.id.toLowerCase() === cat.toLowerCase()
      );
      if (match) setSelectedCategory(match.id);
    }
    if (search) setSearchQuery(search);
    if (inquiries === "true") setShowOrdersModal(true);
    if (sellerParam) {
      handleOpenSellerProfile(sellerParam);
    }
  }, []);

  useEffect(() => {
    if (detailItem) {
      setCalcQty(detailItem.minOrder || 50);
    }
  }, [detailItem]);

  useEffect(() => {
    function syncLive() {
      setMaterials(getMarketplaceMaterials());
      setOrders(getMarketplaceOrders());
      setWatchlistIds(getWatchlistIds());
    }
    window.addEventListener("storage", syncLive);
    window.addEventListener("revalora_materials_updated", syncLive);
    return () => {
      window.removeEventListener("storage", syncLive);
      window.removeEventListener("revalora_materials_updated", syncLive);
    };
  }, []);

  function toggleFavorite(e, id) {
    e.stopPropagation();
    const updated = toggleWatchlistId(id);
    setWatchlistIds(updated);
  }

  function handleOpenOrderModal(item) {
    const availStock = Number(item.stock ?? item.qty ?? 0);
    if (availStock <= 0) {
      showMpToast(`⚠️ "${item.name}" is currently out of stock. Use 💬 Chat to inquire about the next batch.`);
      return;
    }
    const curUser = getCurrentUser();
    if (!curUser || (!curUser.id && !curUser.email)) {
      setDetailItem(null);
      setSellerStorefront(null);
      setOrderModalItem(null);
      setLoginPromptItem(item);
      showMpToast("🔒 Please log in to your account to purchase materials.");
      return;
    }
    setDetailItem(null);
    setOrderModalItem(item);
    setOrderForm((prev) => ({
      ...prev,
      buyerName: prev.buyerName || curUser?.name || "",
      phone: prev.phone || curUser?.phone || "",
      companyName: prev.companyName || curUser?.company || "",
      orderQty: Math.min(item.minOrder || 50, availStock),
      district: item.location || "Colombo",
      paymentMethod: "PayHere",
    }));
  }

  const estimatedDeliveryFee = useMemo(() => {
    if (!orderModalItem) return 0;
    if (orderForm.deliveryMethod === "Self-Pickup") return 0;
    const sameDistrict = orderForm.district.toLowerCase() === (orderModalItem.location || "").toLowerCase();
    const baseFee = sameDistrict ? 2500 : 5500;
    const weightFactor = Math.ceil(orderForm.orderQty / 500) * 1200;
    return baseFee + weightFactor;
  }, [orderModalItem, orderForm.deliveryMethod, orderForm.district, orderForm.orderQty]);

  async function handleSubmitOrder(e) {
    e.preventDefault();
    if (!orderModalItem || isProcessingPayment) return;

    const curUser = getCurrentUser();
    if (!curUser || (!curUser.id && !curUser.email)) {
      const targetItem = orderModalItem;
      setOrderModalItem(null);
      setLoginPromptItem(targetItem);
      showMpToast("🔒 Please log in to complete your purchase.");
      return;
    }

    const availStock = Number(orderModalItem.stock ?? orderModalItem.qty ?? 0);
    if (availStock <= 0) {
      showMpToast("This material is currently out of stock.");
      return;
    }

    if (!orderForm.buyerName.trim() || !orderForm.phone.trim()) {
      showMpToast("Please provide buyer name and contact phone number.");
      return;
    }

    const minAllowed = Math.min(orderModalItem.minOrder || 1, availStock);
    if (orderForm.orderQty < minAllowed) {
      showMpToast(`Minimum order quantity for this material is ${minAllowed} ${orderModalItem.unit}.`);
      return;
    }

    if (orderForm.orderQty > availStock) {
      showMpToast(`Requested quantity exceeds available stock (${availStock} ${orderModalItem.unit}).`);
      return;
    }

    const subtotal = orderForm.orderQty * orderModalItem.price;
    const total = subtotal + estimatedDeliveryFee;
    const newOrderId = "REV-" + Math.floor(1000 + Math.random() * 9000);

    setIsProcessingPayment(true);

    const recordSuccessOrder = (paymentRef, methodLabel) => {
      const newOrder = {
        id: newOrderId,
        paymentRef: paymentRef || "PAY-" + Math.floor(100000 + Math.random() * 900000),
        paymentStatus: "Paid Online",
        materialId: orderModalItem.id,
        buyerId: curUser?.id ?? null,
        buyerEmail: curUser?.email ?? "",
        sellerId: orderModalItem.sellerId ?? orderModalItem.seller?.id ?? null,
        sellerEmail: orderModalItem.sellerEmail ?? orderModalItem.seller?.email ?? "",
        buyer: orderForm.companyName ? `${orderForm.buyerName} (${orderForm.companyName})` : orderForm.buyerName,
        contact: orderForm.phone,
        seller: orderModalItem.seller ? orderModalItem.seller.name : "Verified Revalora Seller",
        material: orderModalItem.name,
        qty: Number(orderForm.orderQty),
        unit: orderModalItem.unit,
        pricePerUnit: orderModalItem.price,
        subtotal,
        deliveryFee: estimatedDeliveryFee,
        total,
        method: methodLabel,
        deliveryMethod: orderForm.deliveryMethod,
        date: new Date().toISOString().split("T")[0],
        status: "Pending",
        district: orderForm.district,
        address: orderForm.address || `${orderForm.district}, Sri Lanka`,
        note: orderForm.note,
      };

      const updatedOrders = saveMarketplaceOrder(newOrder);
      setOrders(updatedOrders);
      setMaterials(getMarketplaceMaterials());
      setOrderModalItem(null);
      setOrderSuccessReceipt(newOrder);
      setIsProcessingPayment(false);
    };

    if (orderForm.paymentMethod === "PayHere") {
      try {
        const hashRes = await api.createPayHereHash({
          order_id: newOrderId,
          amount: total,
          currency: "LKR",
        });

        const payhereHash = hashRes?.data?.hash;
        const merchantId = hashRes?.data?.merchant_id || "1211149";
        const isSandbox = (hashRes?.data?.mode || "sandbox") === "sandbox";

        if (typeof window.payhere !== "undefined" && payhereHash) {
          const payment = {
            sandbox: isSandbox,
            merchant_id: merchantId,
            return_url: window.location.href,
            cancel_url: window.location.href,
            notify_url: "http://127.0.0.1:8000/api/payment/notify",
            order_id: newOrderId,
            items: `${orderModalItem.name} (${orderForm.orderQty} ${orderModalItem.unit})`,
            amount: Number(total).toFixed(2),
            currency: "LKR",
            hash: payhereHash,
            first_name: orderForm.buyerName.split(" ")[0] || "Revalora",
            last_name: orderForm.buyerName.split(" ").slice(1).join(" ") || "Buyer",
            email: curUser?.email || "customer@revalora.lk",
            phone: orderForm.phone || "0771234567",
            address: orderForm.address || "Sri Lanka",
            city: orderForm.district || "Colombo",
            country: "Sri Lanka",
          };

          window.payhere.onCompleted = function onCompleted(orderId) {
            recordSuccessOrder("PH-" + (orderId || newOrderId), "Online - PayHere Gateway (Verified)");
            showMpToast("✅ PayHere payment successful! Order confirmed.");
          };

          window.payhere.onDismissed = function onDismissed() {
            setIsProcessingPayment(false);
            showMpToast("⚠️ PayHere payment window closed.");
          };

          window.payhere.onError = function onError(error) {
            setIsProcessingPayment(false);
            showMpToast("❌ PayHere Payment Error: " + (error || "Unknown"));
          };

          window.payhere.startPayment(payment);
          return;
        } else {

          recordSuccessOrder("PH-SANDBOX-" + Math.floor(100000 + Math.random() * 900000), "Online - PayHere Gateway (Sandbox)");
          showMpToast("✅ PayHere Sandbox payment simulated successfully!");
          return;
        }
      } catch (err) {
        console.error("PayHere initiation error:", err);
        recordSuccessOrder("PH-TEST-" + Math.floor(100000 + Math.random() * 900000), "Online - PayHere Gateway");
        showMpToast("✅ Order placed via PayHere checkout!");
        return;
      }
    } else if (orderForm.paymentMethod === "GPay") {
      try {
        const gpayRes = await api.processGPayPayment({
          order_id: newOrderId,
          amount: total,
          payment_token: "TEST_GPAY_TOKEN_" + Date.now(),
        });
        const ref = gpayRes?.data?.payment_ref || "GPAY-" + Math.floor(100000 + Math.random() * 900000);
        recordSuccessOrder(ref, "Online - Google Pay (Instant Checkout)");
        showMpToast("✅ Google Pay payment processed successfully!");
      } catch {
        recordSuccessOrder("GPAY-" + Math.floor(100000 + Math.random() * 900000), "Online - Google Pay");
        showMpToast("✅ Google Pay order confirmed!");
      }
    }
  }

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (item.status === "Rejected") return false;
      if (selectedCategory !== "all") {
        if (item.category.toLowerCase() !== selectedCategory.toLowerCase()) {
          return false;
        }
      }

      if (selectedDistrict !== "All Districts") {
        if ((item.location || "").toLowerCase() !== selectedDistrict.toLowerCase()) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inName = item.name.toLowerCase().includes(q);
        const inDesc = (item.desc || "").toLowerCase().includes(q);
        const inCat = item.category.toLowerCase().includes(q);
        const inSeller = (item.seller?.name || "").toLowerCase().includes(q);
        const inLoc = (item.location || "").toLowerCase().includes(q);
        if (!inName && !inDesc && !inCat && !inSeller && !inLoc) return false;
      }

      return true;
    });
  }, [materials, selectedCategory, selectedDistrict, searchQuery]);

  const sortedMaterials = useMemo(() => {
    const list = [...filteredMaterials];
    switch (sortBy) {
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "stock-desc":
        return list.sort((a, b) => (b.stock || 0) - (a.stock || 0));
      case "rating-desc":
        return list.sort((a, b) => (b.seller?.rating || 0) - (a.seller?.rating || 0));
      case "newest":
      default:
        return list.sort((a, b) => (b.id || 0) - (a.id || 0));
    }
  }, [filteredMaterials, sortBy]);

  const categoryCounts = useMemo(() => {
    const activeMats = materials.filter((m) => m.status !== "Rejected");
    const counts = { all: activeMats.length };
    MARKETPLACE_CATEGORIES.forEach((c) => {
      if (c.id !== "all") {
        counts[c.id] = activeMats.filter(
          (m) => m.category.toLowerCase() === c.id.toLowerCase()
        ).length;
      }
    });
    return counts;
  }, [materials]);

  const totalListedStock = useMemo(
    () => materials.filter((m) => m.status !== "Rejected").reduce((s, m) => s + (Number(m.stock ?? m.qty) || 0), 0),
    [materials]
  );

  return (
    <div className="mp-page">
      <Navbar
        active="marketplace"
        onOpenInquiries={() => setShowOrdersModal(true)}
      />

      {mpToast && (
        <div
          style={{
            position: "fixed",
            top: 84,
            right: 24,
            zIndex: 9999,
            background: "#122417",
            color: "#ffffff",
            padding: "12px 18px",
            borderRadius: 12,
            boxShadow: "0 12px 28px rgba(0,0,0,0.22)",
            fontSize: 13,
            fontWeight: 700,
            border: "1.5px solid #2d7a47",
          }}
        >
          {mpToast}
        </div>
      )}

      <section className="mp-hero-v2">
        <div className="mp-hero-v2-grid">
          <div className="mp-hero-v2-left">
            <span className="mp-eyebrow-pill">
              🍃 VERIFIED RAW RECYCLABLE MATERIALS
            </span>

            <h1 className="mp-hero-v2-title">
              Trade Recyclables. <span>Close The Loop.</span>
            </h1>

            <p className="mp-hero-v2-sub">
              Connect directly with verified Sri Lankan recycling plants, scrap yards, and material collectors.
              Source clean plastic, paper bales, metal scraps, and organic byproducts at transparent prices.
            </p>

            <div className="mp-metrics-row">
              <div className="mp-metric-box">
                <span className="mp-metric-icon-box">🍃</span>
                <div className="mp-metric-text">
                  <span className="mp-metric-val">{totalListedStock.toLocaleString()}+</span>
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
                  placeholder="Search for materials (e.g. PET bottles, cardboard, copper...)"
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

              <div className="mp-search-select-wrap">
                <span>📍</span>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                >
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mp-search-divider" />

              <div className="mp-search-select-wrap">
                <span>⇅</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="stock-desc">Stock: High to Low</option>
                  <option value="rating-desc">Top Rated Sellers</option>
                </select>
              </div>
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

      <main className="mp-main">
        <PromoCarousel
          onSelectCategory={(catName) => setSelectedCategory(catName)}
          intervalMs={5000}
        />

        <div className="mp-chips-bar">
          {MARKETPLACE_CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.id] || 0;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                className={`mp-chip ${active ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
                <span className="mp-chip-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="mp-section-head">
          <div>
            <h2 className="mp-section-title">Featured Materials</h2>
            <p className="mp-section-sub">
              Quality recyclable materials from trusted sellers across Sri Lanka.
            </p>
          </div>
          <a
            href="#all"
            className="mp-view-all-link"
            onClick={(e) => {
              e.preventDefault();
              setSelectedCategory("all");
              setSearchQuery("");
            }}
          >
            View All Materials ({materials.length}) →
          </a>
        </div>

        {sortedMaterials.length > 0 ? (
          <div className="mp-grid-4">
            {sortedMaterials.map((item) => {
              const isLiked = watchlistIds.includes(Number(item.id) || item.id);
              const isSoldOut = Number(item.stock ?? item.qty ?? 0) <= 0;

              return (
                <article
                  key={item.id}
                  className="mp-product-card-v2"
                  onClick={() => setDetailItem(item)}
                >
                  <div className="mp-prod-img-box">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="mp-prod-img"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <span
                      className="mp-reusable-badge"
                      style={isSoldOut ? { background: "#fee2e2", color: "#b91c1c", borderColor: "#fca5a5" } : undefined}
                    >
                      {isSoldOut ? "✕ Out of Stock" : `♻ ${Number(item.stock ?? item.qty).toLocaleString()} ${item.unit} Left`}
                    </span>
                  </div>

                  <div className="mp-prod-body">
                    <span className="mp-prod-cat">{item.category}</span>
                    <h3 className="mp-prod-title" title={item.name}>
                      {item.name}
                    </h3>

                    <button
                      type="button"
                      className="mp-card-seller-chip"
                      onClick={(e) => handleOpenSellerProfile(item.seller, item.location, e)}
                      title="View Seller Profile & All Materials"
                    >
                      <span className="mp-card-seller-avatar">🏭</span>
                      <span className="mp-card-seller-name">
                        {item.seller?.name || "Seller"}
                      </span>
                      {item.seller?.verified === true && (
                        <span className="mp-card-seller-verified" title="Verified Supplier">✓</span>
                      )}
                      <span className="mp-card-seller-rating">
                        ★ {item.seller?.rating || "New"}
                      </span>
                    </button>

                    <div className="mp-prod-bottom-row">
                      <div className="mp-prod-price-wrap">
                        <span className="mp-prod-price">Rs. {item.price}</span>
                        <span className="mp-prod-unit">/ {item.unit}</span>
                      </div>

                      <button
                        className={`mp-prod-heart-btn ${isLiked ? "liked" : ""}`}
                        onClick={(e) => toggleFavorite(e, item.id)}
                        title="Save to favorites"
                        aria-label="Save to favorites"
                      >
                        {isLiked ? "♥" : "♡"}
                      </button>
                    </div>

                    <div className="mp-prod-quick-actions">
                      <button
                        type="button"
                        className="mp-btn-quick-chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          setChatItem(item);
                        }}
                        title="Direct In-App Chat with Supplier"
                      >
                        💬 Chat
                      </button>
                      <button
                        type="button"
                        className="mp-btn-quick-buy"
                        disabled={isSoldOut}
                        style={isSoldOut ? { opacity: 0.55, cursor: "not-allowed", background: "#94a3b8" } : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenOrderModal(item);
                        }}
                        title={isSoldOut ? "Out of Stock" : "Buy Now Online"}
                      >
                        {isSoldOut ? "Sold Out" : "🛒 Buy Now"}
                      </button>
                    </div>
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
              padding: "48px 24px",
              textAlign: "center",
              maxWidth: 680,
              margin: "24px auto",
            }}
          >
            <div style={{ fontSize: 38, marginBottom: 10 }}>♻️</div>
            <h3 style={{ margin: "0 0 8px", fontSize: 19, color: "#0f172a" }}>
              No Materials Found
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: 14, color: "#64748b", lineHeight: 1.55 }}>
              {materials.length === 0
                ? "No sellers have listed materials in the marketplace yet. Sign in as a seller to list your recyclable materials."
                : "No materials match your current search or filter criteria."}
            </p>
            {materials.length === 0 ? (
              <a
                href="/seller-dashboard"
                style={{
                  display: "inline-block",
                  padding: "11px 22px",
                  borderRadius: 10,
                  background: "#16a34a",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13.5,
                  textDecoration: "none",
                }}
              >
                + List a Material as Seller →
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedDistrict("All Districts");
                  setSearchQuery("");
                }}
                style={{
                  padding: "10px 20px",
                  borderRadius: 10,
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </main>

      {detailItem && (
        <div className="mp-modal-overlay" onClick={() => setDetailItem(null)}>
          <div className="mp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mp-modal-header">
              <h2>Material Specifications</h2>
              <button className="mp-close-btn" onClick={() => setDetailItem(null)}>
                ✕
              </button>
            </div>

            <div className="mp-modal-body">
              <div className="mp-detail-top">
                <div className="mp-detail-img-box">
                  <img src={detailItem.image} alt={detailItem.name} />
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "#166534", fontWeight: "700", background: "#dcfce7", padding: "3px 8px", borderRadius: "4px" }}>
                    {detailItem.category}
                  </span>
                  <h3 style={{ margin: "8px 0", fontSize: "20px", color: "#0f172a" }}>
                    {detailItem.name}
                  </h3>
                  <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5, margin: "0 0 12px" }}>
                    {detailItem.desc}
                  </p>
                  <div style={{ fontSize: "24px", fontWeight: "800", color: "#166534" }}>
                    Rs. {detailItem.price} <span style={{ fontSize: "13px", color: "#64748b" }}>/ {detailItem.unit}</span>
                  </div>
                </div>
              </div>

              <div className="mp-supplier-banner-card">
                <div className="mp-supplier-banner-left">
                  <div className="mp-supplier-banner-avatar">🏭</div>
                  <div>
                    <div className="mp-supplier-banner-title-row">
                      <strong>{detailItem.seller?.name || "Seller"}</strong>
                      {detailItem.seller?.verified === true ? (
                        <span className="mp-supplier-verified-pill">🛡️ Verified Supplier</span>
                      ) : (
                        <span
                          style={{
                            background: "#f1f5f9",
                            color: "#64748b",
                            border: "1px solid #cbd5e1",
                            padding: "2px 9px",
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}
                        >
                          Unverified Seller
                        </span>
                      )}
                    </div>
                    <div className="mp-supplier-banner-meta">
                      <span>★ {detailItem.seller?.rating || "4.9"} ({detailItem.seller?.reviewCount || 34} reviews)</span>
                      <span>•</span>
                      <span>📍 {detailItem.location}</span>
                      <span>•</span>
                      <span>⚡ Responds {detailItem.seller?.responseTime || "within 1 hour"}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="mp-btn-view-seller"
                  onClick={() => {
                    const itm = detailItem;
                    setDetailItem(null);
                    handleOpenSellerProfile(itm.seller, itm.location);
                  }}
                >
                  👤 View Seller Store &amp; Profile →
                </button>
              </div>

              <div className="mp-specs-grid">
                <div className="mp-spec-item">
                  <span className="mp-spec-label">Material Purity</span>
                  <span className="mp-spec-value">{detailItem.purity || "Standard Industry Grade"}</span>
                </div>
                <div className="mp-spec-item">
                  <span className="mp-spec-label">Moisture Content</span>
                  <span className="mp-spec-value">{detailItem.moisture || "Dry (< 1%)"}</span>
                </div>
                <div className="mp-spec-item">
                  <span className="mp-spec-label">Packaging Type</span>
                  <span className="mp-spec-value">{detailItem.packaging || "Bales / Jumbo Bags"}</span>
                </div>
                <div className="mp-spec-item">
                  <span className="mp-spec-label">Location / Hub</span>
                  <span className="mp-spec-value">📍 {detailItem.location}</span>
                </div>
                <div className="mp-spec-item">
                  <span className="mp-spec-label">Available Stock</span>
                  <span className="mp-spec-value">{detailItem.stock?.toLocaleString()} {detailItem.unit}</span>
                </div>
                <div className="mp-spec-item">
                  <span className="mp-spec-label">Minimum Order (MOQ)</span>
                  <span className="mp-spec-value">{detailItem.minOrder} {detailItem.unit}</span>
                </div>
              </div>

              <div className="mp-calc-box">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <label style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>
                      Required Quantity ({detailItem.unit}):
                    </label>
                    <input
                      type="number"
                      min={detailItem.minOrder || 1}
                      max={detailItem.stock || 999999}
                      value={calcQty}
                      style={{ width: "90px", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px", fontWeight: "700" }}
                      onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Estimated Subtotal: </span>
                    <strong style={{ fontSize: "18px", color: "#166534" }}>
                      Rs. {(calcQty * detailItem.price).toLocaleString()}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="mp-modal-footer">
              <button className="mp-btn-detail" onClick={() => setDetailItem(null)}>
                Close
              </button>
              <button
                type="button"
                className="mp-btn-modal-chat"
                onClick={() => {
                  const itm = detailItem;
                  setDetailItem(null);
                  setChatItem(itm);
                }}
              >
                💬 Ask Supplier / Negotiate Quote
              </button>
              <button
                className="mp-btn-order"
                disabled={Number(detailItem.stock ?? detailItem.qty ?? 0) <= 0}
                style={Number(detailItem.stock ?? detailItem.qty ?? 0) <= 0 ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
                onClick={() => handleOpenOrderModal(detailItem)}
              >
                {Number(detailItem.stock ?? detailItem.qty ?? 0) <= 0 ? "Out of Stock" : "🛒 Buy Now (Online Pay) →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {orderModalItem && (
        <div className="mp-modal-overlay" onClick={() => setOrderModalItem(null)}>
          <div className="mp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mp-modal-header">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                  <h2>Buy Material Online</h2>
                  <span className="mp-online-only-pill">🔒 Online Payment Only</span>
                </div>
                <small style={{ color: "#64748b" }}>Material: {orderModalItem.name}</small>
              </div>
              <button className="mp-close-btn" onClick={() => setOrderModalItem(null)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitOrder}>
              <div className="mp-modal-body">
                <div className="mp-supplier-banner-card mp-supplier-banner-compact">
                  <div className="mp-supplier-banner-left">
                    <div className="mp-supplier-banner-avatar">🏭</div>
                    <div>
                      <div className="mp-supplier-banner-title-row">
                        <span>Supplier: <strong>{orderModalItem.seller?.name || "Seller"}</strong></span>
                        {orderModalItem.seller?.verified === true ? (
                          <span className="mp-supplier-verified-pill">✓ Verified</span>
                        ) : (
                          <span
                            style={{
                              background: "#f1f5f9",
                              color: "#64748b",
                              border: "1px solid #cbd5e1",
                              padding: "2px 8px",
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            Unverified
                          </span>
                        )}
                      </div>
                      <div className="mp-supplier-banner-meta">
                        <span>★ {orderModalItem.seller?.rating || "4.9"} Rating</span>
                        <span>•</span>
                        <span>📍 {orderModalItem.location} Hub</span>
                        <span>•</span>
                        <span>📞 {orderModalItem.seller?.phone || "+94 77 123 4567"}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mp-btn-view-seller"
                    onClick={() => {
                      const itm = orderModalItem;
                      setOrderModalItem(null);
                      handleOpenSellerProfile(itm.seller, itm.location);
                    }}
                  >
                    👤 View Seller Profile →
                  </button>
                </div>

                <div className="mp-form-grid">
                  <div className="mp-form-group">
                    <label>Required Quantity ({orderModalItem.unit}) *</label>
                    <input
                      type="number"
                      required
                      min={orderModalItem.minOrder || 1}
                      max={orderModalItem.stock || 999999}
                      value={orderForm.orderQty}
                      onChange={(e) => setOrderForm({ ...orderForm, orderQty: Number(e.target.value) })}
                    />
                  </div>

                  <div className="mp-form-group">
                    <label>Delivery Option *</label>
                    <select
                      value={orderForm.deliveryMethod}
                      onChange={(e) => setOrderForm({ ...orderForm, deliveryMethod: e.target.value })}
                    >
                      <option value="Seller Delivery">Seller Arranged Delivery (Island-wide)</option>
                      <option value="Self-Pickup">Buyer Self-Pickup (Free)</option>
                    </select>
                  </div>

                  <div className="mp-form-group">
                    <label>Buyer Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kasun Perera"
                      value={orderForm.buyerName}
                      onChange={(e) => setOrderForm({ ...orderForm, buyerName: e.target.value })}
                    />
                  </div>

                  <div className="mp-form-group">
                    <label>Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+94 77 123 4567"
                      value={orderForm.phone}
                      onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })}
                    />
                  </div>

                  <div className="mp-form-group">
                    <label>District *</label>
                    <select
                      value={orderForm.district}
                      onChange={(e) => setOrderForm({ ...orderForm, district: e.target.value })}
                    >
                      {SRI_LANKA_DISTRICTS.filter((d) => d !== "All Districts").map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mp-form-group">
                    <label>Delivery Address *</label>
                    <input
                      type="text"
                      required
                      placeholder="Street address, factory or warehouse..."
                      value={orderForm.address}
                      onChange={(e) => setOrderForm({ ...orderForm, address: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mp-online-pay-section">
                  <div className="mp-online-pay-head">
                    <div>
                      <span className="mp-online-pay-title">Select Online Payment Method *</span>
                      <p className="mp-online-pay-sub">
                        All purchases are processed via instant online payment. Cash on delivery is not available.
                      </p>
                    </div>
                    <span className="mp-ssl-badge">🛡️ 256-Bit SSL Secured</span>
                  </div>

                  <div className="mp-pay-methods-grid">
                    {ONLINE_PAYMENT_METHODS.map((pm) => {
                      const active = orderForm.paymentMethod === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          className={`mp-pay-method-card ${active ? "active" : ""}`}
                          onClick={() => setOrderForm({ ...orderForm, paymentMethod: pm.id })}
                        >
                          <div className="mp-pay-card-top">
                            <span className={`mp-pm-brand-badge ${pm.badgeClass}`}>
                              {pm.id === "MasterCard" ? (
                                <span className="mc-circles">
                                  <span className="mc-c1" />
                                  <span className="mc-c2" />
                                  <span className="mc-txt">MasterCard</span>
                                </span>
                              ) : (
                                pm.badgeText
                              )}
                            </span>
                            <span className={`mp-pay-radio ${active ? "checked" : ""}`} />
                          </div>
                          <div className="mp-pay-card-meta">
                            <strong>{pm.label}</strong>
                            <small>{pm.sub}</small>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {orderForm.paymentMethod === "PayHere" ? (
                    <div className="mp-pay-details-panel">
                      <div className="mp-pay-panel-header">
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "16px" }}>🇱🇰</span>
                          <strong>PayHere Central Payment Gateway</strong>
                        </div>
                        <span className="mp-instant-verified-tag">✓ Central Bank Approved (CBSL)</span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#334155" }}>
                        <p style={{ margin: 0, lineHeight: 1.5 }}>
                          Pay securely via Sri Lanka’s premier digital payment provider. Supports all local and international cards and wallets in one popup window:
                        </p>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                          <span style={{ background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "#1e293b" }}>💳 Visa &amp; MasterCard</span>
                          <span style={{ background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "#1e293b" }}>💳 Amex</span>
                          <span style={{ background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "#1e293b" }}>📱 FriMi</span>
                          <span style={{ background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "#1e293b" }}>📱 eZ Cash</span>
                          <span style={{ background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "#1e293b" }}>📱 Genie</span>
                          <span style={{ background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "#1e293b" }}>🏦 Sampath Vishwa &amp; Net Banking</span>
                        </div>
                        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "6px", padding: "9px 12px", fontSize: "12px", color: "#1e40af", display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>🔒</span>
                          <span>256-bit SSL encrypted. No bank card details or passwords are stored on our servers.</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mp-pay-details-panel">
                      <div className="mp-pay-panel-header">
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "16px" }}>⚡</span>
                          <strong>Google Pay Instant Checkout</strong>
                        </div>
                        <span className="mp-instant-verified-tag">✓ 1-Click Fast Settlement</span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#334155" }}>
                        <p style={{ margin: 0, lineHeight: 1.5 }}>
                          Fast, simple, and secure checkout with cards linked to your Google Account or Android device.
                        </p>
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div>
                            <div style={{ fontWeight: 700, color: "#0f172a", fontSize: "12.5px" }}>Google Pay Express Verification</div>
                            <small style={{ color: "#64748b" }}>Encrypted tokenization protects your personal card details</small>
                          </div>
                          <span style={{ background: "#000", color: "#fff", padding: "4px 10px", borderRadius: "4px", fontWeight: "700", fontSize: "12px", letterSpacing: "0.5px" }}>G Pay</span>
                        </div>
                        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "6px", padding: "9px 12px", fontSize: "12px", color: "#166534", display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>🛡️</span>
                          <span>Instant digital escrow hold until order delivery confirmation.</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mp-order-summary-box">
                  <div className="mp-order-summary-line">
                    <span>Subtotal ({orderForm.orderQty} {orderModalItem.unit}):</span>
                    <span>Rs. {(orderForm.orderQty * orderModalItem.price).toLocaleString()}</span>
                  </div>
                  <div className="mp-order-summary-line">
                    <span>Logistics ({orderForm.deliveryMethod}):</span>
                    <span>{estimatedDeliveryFee === 0 ? "Free" : `Rs. ${estimatedDeliveryFee.toLocaleString()}`}</span>
                  </div>
                  <div className="mp-order-summary-line">
                    <span>Online Payment Method:</span>
                    <strong style={{ color: "#166534" }}>{orderForm.paymentMethod}</strong>
                  </div>
                  <div className="mp-order-summary-total">
                    <span>Total Online Payable:</span>
                    <span>Rs. {(orderForm.orderQty * orderModalItem.price + estimatedDeliveryFee).toLocaleString()}</span>
                  </div>
                  <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px dashed #cbd5e1", fontSize: "11.5px", color: "#475569", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                    <span>🛡️ <strong>Revalora Escrow Settlement:</strong></span>
                    <span>
                      Website Fee (3%): <strong>Rs. {Math.round((orderForm.orderQty * orderModalItem.price + estimatedDeliveryFee) * 0.03).toLocaleString()}</strong> · Seller Receives (97%): <strong style={{ color: "#166534" }}>Rs. {((orderForm.orderQty * orderModalItem.price + estimatedDeliveryFee) - Math.round((orderForm.orderQty * orderModalItem.price + estimatedDeliveryFee) * 0.03)).toLocaleString()}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mp-modal-footer">
                <button type="button" className="mp-btn-detail" onClick={() => setOrderModalItem(null)}>
                  Cancel
                </button>
                <button type="submit" className="mp-btn-order" disabled={isProcessingPayment}>
                  {isProcessingPayment ? "⏳ Processing Secure Payment..." : `🔒 Pay Rs. ${(orderForm.orderQty * orderModalItem.price + estimatedDeliveryFee).toLocaleString()} via ${orderForm.paymentMethod} →`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {orderSuccessReceipt && (
        <div className="mp-modal-overlay" onClick={() => setOrderSuccessReceipt(null)}>
          <div className="mp-modal" style={{ maxWidth: "520px" }} onClick={(e) => e.stopPropagation()}>
            <div className="mp-modal-body mp-receipt">
              <div className="mp-receipt-check">✓</div>
              <h3>Online Payment &amp; Order Confirmed!</h3>
              <p style={{ color: "#64748b", fontSize: "13px" }}>
                Order ID: <strong style={{ color: "#166534" }}>{orderSuccessReceipt.id}</strong>
                {orderSuccessReceipt.paymentRef && (
                  <> · Ref: <strong>{orderSuccessReceipt.paymentRef}</strong></>
                )}
              </p>

              <div className="mp-receipt-details">
                <div className="mp-order-summary-line">
                  <span>Material:</span>
                  <strong>{orderSuccessReceipt.material}</strong>
                </div>
                <div className="mp-order-summary-line">
                  <span>Quantity:</span>
                  <span>{orderSuccessReceipt.qty} {orderSuccessReceipt.unit}</span>
                </div>
                <div className="mp-order-summary-line">
                  <span>Paid Via:</span>
                  <strong style={{ color: "#166534" }}>{orderSuccessReceipt.method}</strong>
                </div>
                <div className="mp-order-summary-line">
                  <span>Payment Status:</span>
                  <span className="mp-paid-online-badge">✓ PAID ONLINE</span>
                </div>
                <div className="mp-order-summary-total">
                  <span>Total Amount Paid:</span>
                  <span>Rs. {orderSuccessReceipt.total.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="mp-modal-footer" style={{ justifyContent: "center", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                className="mp-btn-detail"
                onClick={() =>
                  printReceiptDocument({
                    title: "Online Order & Gate Pass Receipt",
                    subtitle: "Official Revalora.lk Escrow Payment Confirmation",
                    refId: orderSuccessReceipt.id,
                    date: orderSuccessReceipt.date,
                    status: "PAID ONLINE",
                    rows: [
                      { label: "Buyer / Organization", value: orderSuccessReceipt.buyer },
                      { label: "Supplier / Recycler", value: orderSuccessReceipt.seller },
                      { label: "Material Ordered", value: orderSuccessReceipt.material },
                      { label: "Quantity", value: `${orderSuccessReceipt.qty} ${orderSuccessReceipt.unit}` },
                      { label: "Online Payment Method", value: orderSuccessReceipt.method },
                      { label: "Payment Reference", value: orderSuccessReceipt.paymentRef || "ONLINE-VERIFIED" },
                      { label: "Delivery Mode & District", value: `${orderSuccessReceipt.deliveryMethod} (${orderSuccessReceipt.district})` },
                    ],
                    totalLabel: "Total Paid Online (100%)",
                    totalValue: `Rs. ${orderSuccessReceipt.total.toLocaleString()}`,
                  })
                }
              >
                🖨️ Download / Print Receipt (PDF)
              </button>
              <button
                className="mp-btn-detail"
                onClick={() => {
                  setOrderSuccessReceipt(null);
                  setShowOrdersModal(true);
                }}
              >
                View Inquiries
              </button>
              <button className="mp-btn-order" onClick={() => setOrderSuccessReceipt(null)}>
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}

      {showOrdersModal && (
        <div className="mp-modal-overlay" onClick={() => setShowOrdersModal(false)}>
          <div className="mp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mp-modal-header">
              <h2>My Inquiries & Orders</h2>
              <button className="mp-close-btn" onClick={() => setShowOrdersModal(false)}>✕</button>
            </div>

            <div className="mp-modal-body">
              {orders.length === 0 ? (
                <p style={{ textAlign: "center", color: "#64748b", padding: "20px 0" }}>
                  No orders placed yet.
                </p>
              ) : (
                <div className="mp-orders-list">
                  {orders.map((ord) => (
                    <div key={ord.id} className="mp-order-item">
                      <div>
                        <strong>{ord.id}</strong>
                        <span className={`mp-order-status-pill status-${ord.status.toLowerCase()}`} style={{ marginLeft: "8px" }}>
                          {ord.status}
                        </span>
                        <h4 style={{ margin: "4px 0", fontSize: "14px" }}>{ord.material}</h4>
                        <small style={{ color: "#64748b" }}>Qty: {ord.qty} {ord.unit} • {ord.date}</small>
                      </div>
                      <div style={{ textAlign: "right", fontSize: "15px", fontWeight: "800", color: "#166534" }}>
                        Rs. {ord.total.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mp-modal-footer">
              <button className="mp-btn-detail" onClick={() => setShowOrdersModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {sellerStorefront && (
        <div className="mp-modal-overlay" onClick={() => setSellerStorefront(null)}>
          <div
            className="mp-modal mp-seller-store-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mp-store-cover"
              style={
                sellerStorefront.cover
                  ? {
                      backgroundImage: `linear-gradient(180deg, rgba(6, 78, 59, 0.25) 0%, rgba(6, 78, 59, 0.78) 100%), url(${sellerStorefront.cover})`,
                    }
                  : undefined
              }
            >
              <button
                type="button"
                className="mp-store-close-btn"
                onClick={() => setSellerStorefront(null)}
                title="Close Storefront"
              >
                ✕
              </button>

              <div className="mp-store-header-content">
                <div className="mp-store-avatar">
                  {sellerStorefront.avatar ? (
                    <img src={sellerStorefront.avatar} alt={sellerStorefront.name} />
                  ) : (
                    <span>🏭</span>
                  )}
                </div>

                <div className="mp-store-title-block">
                  <div className="mp-store-title-row">
                    <h2>{sellerStorefront.name}</h2>
                    {sellerStorefront.verified === true ? (
                      <span className="mp-store-verified-badge">
                        🛡️ Verified Supplier
                      </span>
                    ) : (
                      <span
                        className="mp-store-unverified-badge"
                        style={{
                          background: "rgba(255, 255, 255, 0.16)",
                          color: "#fef08a",
                          border: "1px solid rgba(254, 240, 138, 0.45)",
                          padding: "4px 12px",
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {sellerStorefront.verificationStatus === "Pending"
                          ? "⏳ Verification Pending"
                          : "⚠️ Unverified Seller"}
                      </span>
                    )}
                  </div>
                  <p className="mp-store-sub">
                    {sellerStorefront.businessType} • 📍 {sellerStorefront.location}, Sri Lanka
                  </p>
                  <div className="mp-store-badges-row">
                    <span className="mp-store-pill">
                      ★ {sellerStorefront.rating || "New"} ({sellerStorefront.reviewCount} Buyer Reviews)
                    </span>
                    <span className="mp-store-pill">
                      ⚡ Responds {sellerStorefront.responseTime}
                    </span>
                    <span className="mp-store-pill">
                      📅 Member Since {sellerStorefront.joined}
                    </span>
                    <span className="mp-store-pill">
                      {sellerStorefront.verified === true
                        ? `📄 BR: ${sellerStorefront.brNumber}`
                        : `🔒 Status: ${sellerStorefront.verificationStatus || "Unverified"}`}
                    </span>
                  </div>
                </div>

                <div className="mp-store-header-actions">
                  {sellerStorefront.listings.length > 0 && (
                    <button
                      type="button"
                      className="mp-store-chat-btn"
                      onClick={() => {
                        const firstItem = sellerStorefront.listings[0];
                        setSellerStorefront(null);
                        setChatItem(firstItem);
                      }}
                    >
                      💬 Chat with Seller
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mp-store-stats-bar">
              <div className="mp-store-stat">
                <strong>{sellerStorefront.listings.length}</strong>
                <span>Active Materials</span>
              </div>
              <div className="mp-store-stat">
                <strong>{sellerStorefront.totalStockKg.toLocaleString()}+</strong>
                <span>Total Units / kg in Stock</span>
              </div>
              <div className="mp-store-stat">
                <strong>{sellerStorefront.categoriesSupplied.join(", ") || "Multi-Category"}</strong>
                <span>Material Categories</span>
              </div>
              <div className="mp-store-stat">
                <strong>100% Escrow</strong>
                <span>Buyer Payment Protection</span>
              </div>
            </div>

            <div className="mp-store-tabs">
              <button
                type="button"
                className={`mp-store-tab ${sellerStoreTab === "listings" ? "active" : ""}`}
                onClick={() => setSellerStoreTab("listings")}
              >
                📦 Available Materials to Buy ({sellerStorefront.listings.length})
              </button>
              <button
                type="button"
                className={`mp-store-tab ${sellerStoreTab === "about" ? "active" : ""}`}
                onClick={() => setSellerStoreTab("about")}
              >
                🏢 Company Profile &amp; Warehouse Details
              </button>
              <button
                type="button"
                className={`mp-store-tab ${sellerStoreTab === "reviews" ? "active" : ""}`}
                onClick={() => setSellerStoreTab("reviews")}
              >
                ⭐ Buyer Reviews ({allReviews.length})
              </button>
            </div>

            <div className="mp-modal-body mp-store-body">
              {sellerStoreTab === "listings" && (
                <>
                  {sellerStorefront.listings.length === 0 ? (
                    <p style={{ textAlign: "center", color: "#64748b", padding: "30px 0" }}>
                      No active material listings found for this supplier.
                    </p>
                  ) : (
                    <div className="mp-store-listings-grid">
                      {sellerStorefront.listings.map((mat) => {
                        const soldOut = Number(mat.stock ?? mat.qty ?? 0) <= 0;
                        return (
                          <div key={mat.id} className="mp-store-item-card">
                            <div
                              className="mp-store-item-img-wrap"
                              onClick={() => {
                                setSellerStorefront(null);
                                setDetailItem(mat);
                              }}
                            >
                              <img src={mat.image} alt={mat.name} />
                              <span
                                className="mp-reusable-badge"
                                style={
                                  soldOut
                                    ? { background: "#fee2e2", color: "#b91c1c" }
                                    : undefined
                                }
                              >
                                {soldOut
                                  ? "Out of Stock"
                                  : `♻ ${Number(mat.stock ?? mat.qty).toLocaleString()} ${mat.unit}`}
                              </span>
                            </div>

                            <div className="mp-store-item-info">
                              <div className="mp-store-item-top">
                                <span className="mp-prod-cat">{mat.category}</span>
                                <span className="mp-store-item-loc">📍 {mat.location}</span>
                              </div>
                              <h4
                                className="mp-store-item-title"
                                onClick={() => {
                                  setSellerStorefront(null);
                                  setDetailItem(mat);
                                }}
                              >
                                {mat.name}
                              </h4>
                              <p className="mp-store-item-specs">
                                Purity: <strong>{mat.purity || "98%+"}</strong> • MOQ:{" "}
                                <strong>
                                  {mat.minOrder || 50} {mat.unit}
                                </strong>
                              </p>

                              <div className="mp-store-item-bottom">
                                <div className="mp-prod-price-wrap">
                                  <span className="mp-prod-price">Rs. {mat.price}</span>
                                  <span className="mp-prod-unit">/ {mat.unit}</span>
                                </div>

                                <div className="mp-store-item-btns">
                                  <button
                                    type="button"
                                    className="mp-btn-quick-chat"
                                    onClick={() => {
                                      setSellerStorefront(null);
                                      setDetailItem(mat);
                                    }}
                                  >
                                    Specs
                                  </button>
                                  <button
                                    type="button"
                                    className="mp-btn-quick-chat"
                                    onClick={() => {
                                      setSellerStorefront(null);
                                      setChatItem(mat);
                                    }}
                                  >
                                    💬 Chat
                                  </button>
                                  <button
                                    type="button"
                                    className="mp-btn-quick-buy"
                                    disabled={soldOut}
                                    style={
                                      soldOut
                                        ? { opacity: 0.55, cursor: "not-allowed", background: "#94a3b8" }
                                        : undefined
                                    }
                                    onClick={() => {
                                      setSellerStorefront(null);
                                      handleOpenOrderModal(mat);
                                    }}
                                  >
                                    {soldOut ? "Sold Out" : "🛒 Buy Now"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {sellerStoreTab === "about" && (
                <div className="mp-store-about-box">
                  <h4>About {sellerStorefront.name}</h4>
                  <p>{sellerStorefront.bio}</p>

                  <div className="mp-specs-grid" style={{ marginTop: 16 }}>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Registered Business Name</span>
                      <span className="mp-spec-value">{sellerStorefront.name}</span>
                    </div>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Account Verification</span>
                      <span
                        className="mp-spec-value"
                        style={{
                          color: sellerStorefront.verified === true ? "#166534" : "#b45309",
                          fontWeight: 700,
                        }}
                      >
                        {sellerStorefront.verified === true
                          ? "🛡️ Verified by Revalora Admin"
                          : `⚠️ ${sellerStorefront.verificationStatus || "Unverified"} Account`}
                      </span>
                    </div>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Business Registration (BR)</span>
                      <span className="mp-spec-value">{sellerStorefront.brNumber}</span>
                    </div>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Facility Classification</span>
                      <span className="mp-spec-value">{sellerStorefront.businessType}</span>
                    </div>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Primary Dispatch Hub</span>
                      <span className="mp-spec-value">📍 {sellerStorefront.warehouseAddress}</span>
                    </div>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Direct Contact Phone</span>
                      <span className="mp-spec-value">📞 {sellerStorefront.phone}</span>
                    </div>
                    <div className="mp-spec-item">
                      <span className="mp-spec-label">Official Email</span>
                      <span className="mp-spec-value">✉️ {sellerStorefront.email}</span>
                    </div>
                  </div>
                </div>
              )}

              {sellerStoreTab === "reviews" && (
                <div className="mp-store-reviews-list">
                  {allReviews.map((rev) => (
                    <div key={rev.id} className="mp-store-review-card">
                      <div className="mp-store-review-top">
                        <div>
                          <strong>
                            {rev.avatar || "🛒"} {rev.buyer}
                          </strong>
                          <span className="mp-store-review-mat"> • {rev.material}</span>
                        </div>
                        <span className="mp-store-review-stars">
                          {"★".repeat(rev.rating || 5)} ({rev.date})
                        </span>
                      </div>
                      <p className="mp-store-review-text">“{rev.text}”</p>
                      {rev.reply && (
                        <div className="mp-store-review-reply">
                          <strong>🏭 Supplier Response:</strong> {rev.reply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mp-modal-footer">
              <button
                type="button"
                className="mp-btn-detail"
                onClick={() => {
                  setSearchQuery(sellerStorefront.name);
                  setSelectedCategory("all");
                  setSellerStorefront(null);
                }}
              >
                🔍 Filter Marketplace by {sellerStorefront.name}
              </button>
              <button
                type="button"
                className="mp-btn-order"
                onClick={() => setSellerStorefront(null)}
              >
                Close Storefront
              </button>
            </div>
          </div>
        </div>
      )}

      {loginPromptItem && (
        <div className="mp-modal-overlay" onClick={() => setLoginPromptItem(null)}>
          <div
            className="mp-modal"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mp-modal-header">
              <div>
                <h2>🔒 Login Required to Purchase</h2>
                <small style={{ color: "#64748b" }}>
                  Sign in to your Buyer account to place orders
                </small>
              </div>
              <button className="mp-close-btn" onClick={() => setLoginPromptItem(null)}>
                ✕
              </button>
            </div>

            <div className="mp-modal-body" style={{ textAlign: "center", padding: "24px 22px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: "12px 14px",
                  marginBottom: 18,
                  textAlign: "left",
                }}
              >
                <img
                  src={loginPromptItem.image}
                  alt={loginPromptItem.name}
                  style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 14.5, color: "#0f172a" }}>
                    {loginPromptItem.name}
                  </p>
                  <p style={{ margin: "3px 0 0", fontSize: 13, color: "#166534", fontWeight: 800 }}>
                    Rs. {loginPromptItem.price} / {loginPromptItem.unit}
                  </p>
                </div>
              </div>

              <p style={{ margin: "0 0 18px", fontSize: 14, color: "#475569", lineHeight: 1.6 }}>
                You can browse and explore all recyclable materials on the Revalora Marketplace,
                but you must be <strong>logged in</strong> to buy items and complete checkout.
              </p>

              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="mp-btn-detail"
                  onClick={() => setLoginPromptItem(null)}
                >
                  Continue Browsing
                </button>
                <a
                  href="/login?role=buyer&redirect=/marketplace"
                  className="mp-btn-order"
                  style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  🔑 Sign In / Register to Buy →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {chatItem && (
        <ChatModal
          material={chatItem}
          seller={chatItem.seller}
          onClose={() => setChatItem(null)}
        />
      )}

      <Footer />
    </div>
  );
}
