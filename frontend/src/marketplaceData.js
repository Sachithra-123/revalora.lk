
import { api } from "./api";

try {
  if (typeof window !== "undefined" && window.localStorage) {
    if (localStorage.getItem("revalora_clean_v5") !== "1") {
      const keepKeys = new Set(["revalora_current_user", "revalora_token", "revalora_lang", "revalora_theme", "revalora_registered_users", "revalora_marketplace_items"]);
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("revalora_") && !keepKeys.has(k)) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("revalora_clean_v4", "1");
      localStorage.setItem("revalora_clean_v5", "1");
    }
  }
} catch (err) {
  console.warn("Storage cleanup check failed:", err);
}

export const SRI_LANKA_DISTRICTS = [
  "All Districts",
  "Colombo",
  "Gampaha",
  "Kalutara",
  "Kandy",
  "Matale",
  "Nuwara Eliya",
  "Galle",
  "Matara",
  "Hambantota",
  "Jaffna",
  "Kilinochchi",
  "Mannar",
  "Vavuniya",
  "Mullaitivu",
  "Batticaloa",
  "Ampara",
  "Trincomalee",
  "Kurunegala",
  "Puttalam",
  "Anuradhapura",
  "Polonnaruwa",
  "Badulla",
  "Monaragala",
  "Ratnapura",
  "Kegalle",
];

export const MARKETPLACE_CATEGORIES = [
  { id: "all", name: "All Materials", icon: "♻️" },
  { id: "Plastic", name: "Plastic", icon: "🧴" },
  { id: "Paper & Cardboard", name: "Paper & Cardboard", icon: "📦" },
  { id: "Glass", name: "Glass", icon: "🍾" },
  { id: "Metal & Scrap", name: "Metal & Scrap", icon: "⚙️" },
  { id: "Wood", name: "Wood", icon: "🪵" },
  { id: "Organic", name: "Organic Biomass", icon: "🍃" },
  { id: "E-Waste", name: "E-Waste", icon: "🔌" },
  { id: "Textiles", name: "Textiles & Fabric", icon: "🧵" },
];

export const DETAILED_CATEGORIES = [
  {
    id: "Plastic",
    name: "Plastic & Polymers",
    shortName: "Plastic",
    icon: "🧴",
    image: "/categories/plastic.jpg",
    tagline: "High-grade industrial resins, recycled flakes, pellets and baled scrap.",
    subtypes: ["HDPE Granules", "Clear PET Flakes", "LDPE Film Rolls", "PP Woven Scrap", "PVC Offcuts"],
    applications: "Pipes & conduits, agricultural crates, polyester fiber, packaging sheets, industrial buckets.",
    priceRange: "Rs. 140 - 240 / kg",
    ecoBenefit: "Saves up to 70% energy compared to virgin plastic manufacturing.",
    color: "#dcfce7",
    accentColor: "#16a34a",
  },
  {
    id: "Paper & Cardboard",
    name: "Paper & Cardboard",
    shortName: "Paper",
    icon: "📦",
    image: "/categories/paper.jpg",
    tagline: "Industrial OCC bales, sorted white office paper, and kraft packaging surplus.",
    subtypes: ["OCC Grade 11 Bales", "Sorted White Paper", "Kraft Paper Rolls", "Duplex Board Scrap"],
    applications: "Corrugated shipping cartons, tissue paper, egg trays, molded pulp packaging.",
    priceRange: "Rs. 40 - 75 / kg",
    ecoBenefit: "Recycling 1 tonne of cardboard saves 17 trees, 7,000 gallons of water and 3 cubic yards of landfill.",
    color: "#fef3c7",
    accentColor: "#d97706",
  },
  {
    id: "Glass",
    name: "Glass Materials",
    shortName: "Glass",
    icon: "🍾",
    image: "/categories/glass.jpg",
    tagline: "Crushed color-sorted cullet, reusable beverage bottles, and clean jars.",
    subtypes: ["Amber Beer Bottles", "Clean Clear Cullet", "Green Glass Scrap", "Crushed Aggregate"],
    applications: "Furnace bottle remelting, terrazzo flooring tiles, decorative landscaping, insulation fiberglass.",
    priceRange: "Rs. 18 - 35 / kg (or Rs. 20-30/pc)",
    ecoBenefit: "Glass is 100% infinitely recyclable with zero loss in chemical purity or quality.",
    color: "#dbeafe",
    accentColor: "#2563eb",
  },
  {
    id: "Metal & Scrap",
    name: "Metal & Industrial Scrap",
    shortName: "Metal",
    icon: "⚙️",
    image: "/categories/metal.jpg",
    tagline: "Ferrous and non-ferrous manufacturing scrap, copper wire, and UBC aluminum cans.",
    subtypes: ["Millberry Copper Wire", "Aluminum UBC Cans", "Heavy Melting Steel (HMS)", "Brass Scrap"],
    applications: "Foundry ingot casting, extrusion billets, electrical conductors, machinery components.",
    priceRange: "Rs. 320 - 1,850 / kg",
    ecoBenefit: "Recycled aluminum uses 95% less energy than extracting raw bauxite ore.",
    color: "#f3e8ff",
    accentColor: "#7c3aed",
  },
  {
    id: "Wood",
    name: "Wood & Timber Scrap",
    shortName: "Wood",
    icon: "🪵",
    image: "/categories/wood.jpg",
    tagline: "Reclaimed export pallets, treated pine planks, sawdust and wood shavings.",
    subtypes: ["Reclaimed Pallet Planks", "Kiln-Dried Pine Offcuts", "Clean Hardwood Sawdust", "Timber Offcuts"],
    applications: "Upcycled eco-furniture, wall paneling, biomass energy pellets, agricultural mulch.",
    priceRange: "Rs. 60 - 95 / kg (or Rs. 400-800/pallet)",
    ecoBenefit: "Diverts valuable forestry timber from open incineration and reduces deforestation.",
    color: "#fef9c3",
    accentColor: "#ca8a04",
  },
  {
    id: "Organic",
    name: "Organic Biomass & Biochar",
    shortName: "Organic",
    icon: "🍃",
    image: "/categories/organic.jpg",
    tagline: "Carbonized coconut shells, spent coffee grounds, agricultural byproducts, and compost biomass.",
    subtypes: ["Coconut Shell Charcoal", "Activated Carbon Grade", "Spent Coffee Grounds", "Agricultural Compost"],
    applications: "Water purification filters, air filtration, metallurgy, soil enrichment, shisha briquettes.",
    priceRange: "Rs. 30 - 220 / kg",
    ecoBenefit: "Captures biogenic carbon and replaces fossil coal in industrial thermal heating.",
    color: "#ecfdf5",
    accentColor: "#059669",
  },
  {
    id: "E-Waste",
    name: "E-Waste & Electronics",
    shortName: "E-Waste",
    icon: "🔌",
    image: "/categories/metal.jpg",
    tagline: "Decommissioned PCB circuit boards, telecom server components, and electric motors.",
    subtypes: ["High-Grade Motherboards", "RAM & Connector Scrap", "Telecom Server Boards", "Electric Motor Cores"],
    applications: "Precious metal refining (Gold, Silver, Palladium), copper recovery, electronic component remanufacturing.",
    priceRange: "Rs. 600 - 1,200 / kg",
    ecoBenefit: "Prevents hazardous lead, mercury, and heavy metals from contaminating local groundwater.",
    color: "#e0e7ff",
    accentColor: "#4f46e5",
  },
  {
    id: "Textiles",
    name: "Textiles & Fabric Waste",
    shortName: "Textiles",
    icon: "🧵",
    image: "/categories/paper.jpg",
    tagline: "Pre-consumer export apparel fabric offcuts, pure combed cotton scraps, and denim trimmings.",
    subtypes: ["100% Cotton Knits", "White Cutting Scraps", "Denim Offcuts", "Polyester Textile Waste"],
    applications: "Regenerated cotton yarn spinning, cotton rag specialty paper, industrial cleaning wiping rags.",
    priceRange: "Rs. 75 - 120 / kg",
    ecoBenefit: "Reduces water-intensive virgin cotton cultivation and diverting garment waste from landfills.",
    color: "#fce7f3",
    accentColor: "#db2777",
  },
];

export const MATERIAL_GRADES = [
  "All Grades",
  "Grade A - Washed & Sorted",
  "Industrial Clean Scrap",
  "Post-Consumer Baled",
  "Crushed / Shredded",
  "Raw Surplus",
];

export const INITIAL_MARKETPLACE_MATERIALS = [];

export const INITIAL_MARKETPLACE_ORDERS = [];

const SAMPLE_MATERIAL_IDS = new Set([101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112]);
const SAMPLE_SELLER_IDS = new Set(["SEL-01", "SEL-02", "SEL-03", "SEL-04", "SEL-05", "SEL-06", "SEL-07", "SEL-08"]);
const SAMPLE_SELLER_NAMES = new Set([
  "ecoplast lanka pvt ltd",
  "kelani paper recyclers",
  "wayamba bottle collection hub",
  "central highlands scrap co.",
  "negombo green timbers",
  "coconut triangle bio-energy",
  "ceylon green electronics recycling",
  "apparel circular hub biyagama",
]);

export function isSampleMaterial(m) {
  if (!m) return true;
  const numId = Number(m.id);
  if (SAMPLE_MATERIAL_IDS.has(numId)) return true;
  const sId = String(m.sellerId ?? m.seller_id ?? m.seller?.id ?? "").trim();
  if (SAMPLE_SELLER_IDS.has(sId)) return true;
  const sEmail = String(m.sellerEmail ?? m.seller?.email ?? "").trim().toLowerCase();
  if (sEmail === "seller@ecorecyclers.lk" || sEmail === "seller@revalora.lk") return true;
  const sName = String(typeof m.seller === "string" ? m.seller : m.seller?.name ?? "").trim().toLowerCase();
  if (SAMPLE_SELLER_NAMES.has(sName) && !m.createdByCurrentUser) return true;
  return false;
}

try {
  if (typeof window !== "undefined" && window.localStorage) {
    const rawItems = JSON.parse(localStorage.getItem("revalora_marketplace_items") || "null");
    if (Array.isArray(rawItems)) {
      const realOnly = rawItems.filter((m) => !isSampleMaterial(m));
      if (realOnly.length !== rawItems.length) {
        localStorage.setItem("revalora_marketplace_items", JSON.stringify(realOnly));
      }
    }
  }
} catch (err) {
  console.warn("Sample material cleanup check failed:", err);
}

export function getSellerVerificationDetails(sellerInput) {
  const isObj = typeof sellerInput === "object" && sellerInput !== null;
  const sObj = isObj ? (sellerInput.seller && typeof sellerInput.seller === "object" ? sellerInput.seller : sellerInput) : {};
  const sId = String(sellerInput?.sellerId ?? sellerInput?.seller_id ?? sObj.id ?? "").trim();
  const sEmail = String(sellerInput?.sellerEmail ?? sObj.email ?? "").trim().toLowerCase();
  const sName = String(
    typeof sellerInput === "string"
      ? sellerInput
      : sObj.name ?? (typeof sellerInput?.seller === "string" ? sellerInput.seller : "")
  ).trim();
  const sNameLower = sName.toLowerCase();

  let matchedProfile = null;
  let matchedApp = null;
  let matchedRegUser = null;

  try {
    const regUsers = JSON.parse(localStorage.getItem("revalora_registered_users") || "[]");
    if (Array.isArray(regUsers)) {
      matchedRegUser = regUsers.find((u) => {
        if (!u) return false;
        const uId = String(u.id ?? "").trim();
        const uEmail = String(u.email ?? "").trim().toLowerCase();
        const uName = String(u.business_name || u.name || "").trim().toLowerCase();
        if (sId && uId && sId === uId) return true;
        if (sEmail && uEmail && sEmail === uEmail) return true;
        if (sNameLower && uName && sNameLower === uName) return true;
        return false;
      });
    }
  } catch {

  }

  const effectiveId = sId || String(matchedRegUser?.id ?? "").trim();
  const effectiveEmail = sEmail || String(matchedRegUser?.email ?? "").trim().toLowerCase();

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k === "revalora_seller_profile" || k.startsWith("revalora_seller_profile__"))) {
        try {
          const prof = JSON.parse(localStorage.getItem(k) || "null");
          if (!prof || typeof prof !== "object") continue;
          const pEmail = String(prof.email || "").trim().toLowerCase();
          const pName = String(prof.name || "").trim().toLowerCase();
          const scopeMatch =
            (effectiveId && k === `revalora_seller_profile__${effectiveId}`) ||
            (effectiveEmail && k === `revalora_seller_profile__${effectiveEmail}`);
          const emailMatch = effectiveEmail && pEmail && effectiveEmail === pEmail;
          const nameMatch = sNameLower && pName && sNameLower === pName;
          if (scopeMatch || emailMatch || nameMatch) {
            matchedProfile = prof;
            if (scopeMatch || emailMatch) break;
          }
        } catch {

        }
      }
    }
  } catch {

  }

  try {
    const apps = JSON.parse(localStorage.getItem("revalora_seller_applications") || "[]");
    if (Array.isArray(apps)) {
      matchedApp = apps.find((a) => {
        if (!a) return false;
        const aEmail = String(a.email || "").trim().toLowerCase();
        const aName = String(a.businessName || a.name || "").trim().toLowerCase();
        const aScope = String(a.userScope || "").trim();
        if (effectiveId && aScope === `revalora_seller_profile__${effectiveId}`) return true;
        if (effectiveEmail && (aEmail === effectiveEmail || aScope === `revalora_seller_profile__${effectiveEmail}`)) return true;
        if (sNameLower && aName && sNameLower === aName) return true;
        return false;
      });
    }
  } catch {

  }

  const appStatus = matchedApp?.status;
  const profStatus = matchedProfile?.verificationStatus;
  let verificationStatus = "Unverified";
  if (appStatus === "Verified" || profStatus === "Verified") {
    verificationStatus = "Verified";
  } else if (appStatus === "Pending" || profStatus === "Pending") {
    verificationStatus = "Pending";
  } else if (appStatus === "Rejected" || profStatus === "Rejected") {
    verificationStatus = "Rejected";
  }

  return {
    verified: verificationStatus === "Verified",
    verificationStatus,
    profile: matchedProfile,
    application: matchedApp,
    registeredUser: matchedRegUser,
  };
}

export function isSellerVerified(sellerInput) {
  return getSellerVerificationDetails(sellerInput).verified;
}

function normalizeMaterial(m) {
  const stockVal = m.stock !== undefined ? Number(m.stock) : Number(m.qty || 0);
  const imgVal = m.image || m.photo || "/categories/plastic.jpg";
  const verInfo = getSellerVerificationDetails(m);
  const baseSeller = typeof m.seller === "object" && m.seller !== null ? m.seller : { name: m.seller || "Seller" };
  return {
    ...m,
    stock: stockVal,
    qty: stockVal,
    image: imgVal,
    photo: imgVal,
    status: m.status || "Approved",
    seller: {
      ...baseSeller,
      id: baseSeller.id || m.sellerId || m.seller_id || verInfo.registeredUser?.id || "",
      email: baseSeller.email || m.sellerEmail || verInfo.profile?.email || verInfo.registeredUser?.email || "",
      name: verInfo.profile?.name || baseSeller.name || "Seller",
      verified: verInfo.verified,
      verificationStatus: verInfo.verificationStatus,
    },
  };
}

export async function syncMaterialsFromBackend() {
  try {
    const res = await api.getMaterials();
    if (res.ok && res.data?.data && Array.isArray(res.data.data)) {
      const backendReal = res.data.data
        .filter((m) => !isSampleMaterial(m))
        .map(normalizeMaterial);
      const localReal = getMarketplaceMaterials();
      const mapById = new Map();
      localReal.forEach((item) => mapById.set(String(item.id), item));
      backendReal.forEach((item) => mapById.set(String(item.id), item));
      const merged = Array.from(mapById.values());
      localStorage.setItem("revalora_marketplace_items", JSON.stringify(merged));
      window.dispatchEvent(new Event("revalora_materials_updated"));
      return merged;
    }
  } catch (err) {
    console.warn("Backend material sync error:", err);
  }
  return null;
}

export async function syncOrdersFromBackend() {
  try {
    const u = getCurrentUser();
    if (!u?.token) return null;
    const res = await api.getOrders();
    if (res.ok && res.data?.data && Array.isArray(res.data.data)) {
      const backendOrders = res.data.data
        .map((o) => normalizeOrderFinancials({ ...o, dbId: o.id }))
        .filter((o) => doesOrderBelongToUser(o, u));
      const localOrders = getMarketplaceOrders();
      const mapById = new Map();
      localOrders.forEach((item) => mapById.set(String(item.id), item));
      backendOrders.forEach((item) => mapById.set(String(item.id), item));
      const merged = Array.from(mapById.values());
      localStorage.setItem(acctKey("revalora_orders"), JSON.stringify(merged));
      window.dispatchEvent(new Event("storage"));
      return merged;
    }
  } catch (err) {
    console.warn("Backend order sync error:", err);
  }
  return null;
}

export function getMarketplaceMaterials() {
  try {
    const custom = JSON.parse(localStorage.getItem("revalora_marketplace_items") || "null");
    if (custom && Array.isArray(custom)) {
      return custom.filter((m) => !isSampleMaterial(m)).map(normalizeMaterial);
    }
  } catch (err) {
    console.warn("Failed reading custom marketplace items:", err);
  }
  return [];
}

export function getSellerMaterials() {
  const u = getCurrentUser();
  if (!u) return [];
  const all = getMarketplaceMaterials();
  const uid = String(u.id ?? "").trim();
  const uEmail = String(u.email ?? "").trim().toLowerCase();
  let uName = String(u.business_name || u.name || "").trim().toLowerCase();
  try {
    const prof = JSON.parse(localStorage.getItem(scopedKey("revalora_seller_profile")) || "null");
    if (prof?.name) uName = String(prof.name).trim().toLowerCase();
  } catch {

  }

  return all.filter((m) => {
    const mSellerId = String(m.sellerId ?? m.seller_id ?? m.seller?.id ?? "").trim();
    const mSellerEmail = String(m.sellerEmail ?? m.seller?.email ?? "").trim().toLowerCase();
    const mSellerName = String(typeof m.seller === "string" ? m.seller : m.seller?.name ?? "").trim().toLowerCase();
    if (uid && mSellerId && uid === mSellerId) return true;
    if (uEmail && mSellerEmail && uEmail === mSellerEmail) return true;
    if (uName && mSellerName && uName === mSellerName && m.createdByCurrentUser) return true;
    return false;
  });
}

export function saveMarketplaceMaterials(materials) {
  try {
    const normalized = materials
      .filter((m) => !isSampleMaterial(m))
      .map(normalizeMaterial);
    localStorage.setItem("revalora_marketplace_items", JSON.stringify(normalized));
    window.dispatchEvent(new Event("revalora_materials_updated"));
  } catch (err) {
    console.error("Failed saving marketplace items:", err);
  }
}

export const PLATFORM_COMMISSION_RATE = 0.03;

export function calculateOrderFinancials(totalAmount) {
  const grossTotal = Number(totalAmount) || 0;
  const platformFee = Math.round(grossTotal * PLATFORM_COMMISSION_RATE);
  const sellerPayout = Math.max(0, grossTotal - platformFee);
  return {
    grossTotal,
    commissionRate: 3,
    platformFee,
    sellerPayout,
  };
}

function normalizeOrderFinancials(order) {
  const rawTotal = order.total !== undefined ? order.total : order.totalAmount;
  const { grossTotal, commissionRate, platformFee, sellerPayout } = calculateOrderFinancials(rawTotal);
  return {
    ...order,
    id: order.orderCode || order.id,
    buyerId: order.buyerId ?? order.buyer_id ?? null,
    buyerEmail: String(order.buyerEmail ?? order.buyer_email ?? "").trim().toLowerCase(),
    sellerId: order.sellerId ?? order.seller_id ?? null,
    sellerEmail: String(order.sellerEmail ?? order.seller_email ?? "").trim().toLowerCase(),
    buyer: order.buyer || order.buyerName || "Marketplace Buyer",
    seller: order.seller || order.sellerName || "Marketplace Seller",
    material: order.material || order.materialTitle || "",
    qty: order.qty !== undefined ? Number(order.qty) : Number(order.quantity || 0),
    pricePerUnit: order.pricePerUnit !== undefined ? Number(order.pricePerUnit) : Number(order.unitPrice || 0),
    method: order.method || order.paymentMethod || "Online - PayHere Gateway (LKR)",
    date: order.date || order.orderDate || new Date().toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" }),
    address: order.address || order.deliveryAddress || "",
    contact: order.contact || order.buyerPhone || "",
    total: grossTotal,
    commissionRate,
    platformFee: order.platformFee !== undefined ? Number(order.platformFee) : order.platformCommission !== undefined ? Number(order.platformCommission) : platformFee,
    sellerPayout: order.sellerPayout !== undefined ? Number(order.sellerPayout) : sellerPayout,
  };
}

function doesOrderBelongToUser(order, u) {
  if (!order || !u) return false;
  if (u.role === "admin") return true;
  const uid = String(u.id ?? "").trim().toLowerCase();
  const uEmail = String(u.email ?? "").trim().toLowerCase();

  if (u.role === "seller") {
    const oSellerEmail = String(order.sellerEmail ?? order.seller_email ?? "").trim().toLowerCase();
    const oSellerId = String(order.sellerId ?? order.seller_id ?? "").trim().toLowerCase();
    if (oSellerEmail && uEmail) return oSellerEmail === uEmail;
    if (oSellerId && uid) return oSellerId === uid;
    const myMats = getSellerMaterials();
    if (myMats.length > 0 && order.materialId !== undefined && order.materialId !== null) {
      return myMats.some((m) => String(m.id) === String(order.materialId));
    }
    return false;
  }

  const oBuyerEmail = String(order.buyerEmail ?? order.buyer_email ?? "").trim().toLowerCase();
  const oBuyerId = String(order.buyerId ?? order.buyer_id ?? "").trim().toLowerCase();
  if (oBuyerEmail && uEmail) return oBuyerEmail === uEmail;
  if (oBuyerId && uid) return oBuyerId === uid;
  if (order.buyerScope) return String(order.buyerScope).toLowerCase() === getAccountScope();
  return false;
}

export function getMarketplaceOrders() {
  try {
    const u = getCurrentUser();
    if (!u) return [];

    if (u.role === "admin") {
      const seen = new Set();
      const allOrders = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k === "revalora_orders" || k.startsWith("revalora_orders__"))) {
          try {
            const list = JSON.parse(localStorage.getItem(k) || "null");
            if (Array.isArray(list)) {
              list.forEach((o) => {
                if (o && o.id && !seen.has(o.id)) {
                  seen.add(o.id);
                  allOrders.push(normalizeOrderFinancials(o));
                }
              });
            }
          } catch {}
        }
      }
      return allOrders;
    }

    const seen = new Set();
    const matched = [];
    const ownList = JSON.parse(localStorage.getItem(acctKey("revalora_orders")) || "null");
    if (Array.isArray(ownList)) {
      ownList.forEach((o) => {
        const norm = normalizeOrderFinancials(o);
        if (norm && norm.id && !seen.has(norm.id) && doesOrderBelongToUser(norm, u)) {
          seen.add(norm.id);
          matched.push(norm);
        }
      });
    }

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("revalora_orders__")) {
        try {
          const list = JSON.parse(localStorage.getItem(k) || "null");
          if (Array.isArray(list)) {
            list.forEach((o) => {
              const norm = normalizeOrderFinancials(o);
              if (norm && norm.id && !seen.has(norm.id) && doesOrderBelongToUser(norm, u)) {
                seen.add(norm.id);
                matched.push(norm);
              }
            });
          }
        } catch {}
      }
    }

    return matched;
  } catch (err) {
    console.warn("Failed reading orders:", err);
  }
  return [];
}

export function saveMarketplaceOrdersList(orders) {
  try {
    const normalized = orders.map(normalizeOrderFinancials);
    localStorage.setItem(acctKey("revalora_orders"), JSON.stringify(normalized));
    window.dispatchEvent(new Event("storage"));
    return normalized;
  } catch (err) {
    console.error("Failed saving orders list:", err);
    return orders;
  }
}

export function updateMarketplaceOrderStatus(orderId, newStatus) {
  let targetOrder = null;
  let previousStatus = null;

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("revalora_orders__")) {
      try {
        const list = JSON.parse(localStorage.getItem(k) || "null");
        if (Array.isArray(list) && list.some((o) => o && o.id === orderId)) {
          const nextList = list.map((o) => {
            if (o.id === orderId) {
              previousStatus = o.status;
              targetOrder = normalizeOrderFinancials({ ...o, status: newStatus });
              return targetOrder;
            }
            return o;
          });
          localStorage.setItem(k, JSON.stringify(nextList));
        }
      } catch {}
    }
  }

  const updated = getMarketplaceOrders();

  if (targetOrder) {
    api.updateOrderStatus(targetOrder.dbId || orderId, newStatus).catch((e) =>
      console.warn("Failed syncing order status to backend:", e)
    );
  }

  if (targetOrder && newStatus === "Cancelled" && previousStatus !== "Cancelled") {
    const materials = getMarketplaceMaterials();
    const restoredMaterials = materials.map((m) => {
      if (m.name.toLowerCase() === (targetOrder.material || "").toLowerCase() || m.id === targetOrder.materialId) {
        const nextStock = (Number(m.stock ?? m.qty) || 0) + (Number(targetOrder.qty) || 0);
        return { ...m, stock: nextStock, qty: nextStock };
      }
      return m;
    });
    saveMarketplaceMaterials(restoredMaterials);
  }

  if (targetOrder) {
    addMarketplaceNotification({
      title: `Order #${orderId} ${newStatus}`,
      desc: `Your order for ${targetOrder.qty} ${targetOrder.unit || "kg"} ${targetOrder.material} is now marked as ${newStatus}.`,
      type: "order",
      link: "/buyer-profile",
      icon: newStatus === "Completed" ? "✅" : newStatus === "Dispatched" ? "🚚" : newStatus === "Cancelled" ? "❌" : "⚙️",
    });
  }
  window.dispatchEvent(new Event("storage"));
  return updated;
}

export function saveMarketplaceOrder(newOrder) {
  try {
    const u = getCurrentUser();
    const materials = getMarketplaceMaterials();
    const matchedMat = materials.find(
      (m) => String(m.id) === String(newOrder.materialId) || (m.name && newOrder.material && m.name.toLowerCase() === newOrder.material.toLowerCase())
    );
    const enrichedOrder = {
      ...newOrder,
      buyerId: newOrder.buyerId ?? u?.id ?? null,
      buyerEmail: String(newOrder.buyerEmail ?? u?.email ?? "").trim().toLowerCase(),
      buyerScope: getAccountScope(),
      sellerId: newOrder.sellerId ?? matchedMat?.sellerId ?? matchedMat?.seller?.id ?? null,
      sellerEmail: String(newOrder.sellerEmail ?? matchedMat?.sellerEmail ?? matchedMat?.seller?.email ?? "").trim().toLowerCase(),
    };
    const normalizedNew = normalizeOrderFinancials(enrichedOrder);
    const existing = getMarketplaceOrders();
    const updated = [normalizedNew, ...existing];
    localStorage.setItem(acctKey("revalora_orders"), JSON.stringify(updated));

    const sellerScopes = new Set();
    if (normalizedNew.sellerId) sellerScopes.add(String(normalizedNew.sellerId).toLowerCase());
    if (normalizedNew.sellerEmail) sellerScopes.add(String(normalizedNew.sellerEmail).toLowerCase());
    sellerScopes.forEach((sc) => {
      const sKey = `revalora_orders__${sc}`;
      if (sKey !== acctKey("revalora_orders")) {
        try {
          const sOrders = JSON.parse(localStorage.getItem(sKey) || "[]");
          if (Array.isArray(sOrders) && !sOrders.some((o) => o.id === normalizedNew.id)) {
            localStorage.setItem(sKey, JSON.stringify([normalizedNew, ...sOrders]));
          }
        } catch {}
      }
    });

    const updatedMaterials = materials.map((m) => {
      if (m.name.toLowerCase() === newOrder.material.toLowerCase() || m.id === newOrder.materialId) {
        const remainingStock = Math.max(0, (m.stock || m.qty || 0) - newOrder.qty);
        return { ...m, stock: remainingStock, qty: remainingStock };
      }
      return m;
    });
    saveMarketplaceMaterials(updatedMaterials);

    addMarketplaceNotification({
      title: "Order Placed Successfully",
      desc: `Order #${newOrder.id} for ${newOrder.qty} ${newOrder.unit} ${newOrder.material} has been confirmed.`,
      type: "order",
      link: "/buyer-profile",
      icon: "📦",
    });

    api.createOrder({
      order_code: newOrder.id,
      material_id: newOrder.materialId,
      quantity: newOrder.qty,
      delivery_address: newOrder.deliveryAddress || newOrder.shippingAddress || newOrder.address || "Default Delivery Address",
      district: newOrder.district || "Colombo",
      buyer_phone: newOrder.buyerPhone || newOrder.contact || "",
      payment_method: newOrder.paymentMethod || newOrder.method || "Bank Transfer",
    })
      .then((res) => {
        if (res?.ok && res.data?.data?.id) {
          const currentOrders = getMarketplaceOrders().map((o) =>
            o.id === normalizedNew.id ? { ...o, dbId: res.data.data.id } : o
          );
          saveMarketplaceOrdersList(currentOrders);
        }
      })
      .catch((e) => console.warn("Failed saving order to backend:", e));

    window.dispatchEvent(new Event("storage"));
    return updated;
  } catch (err) {
    console.error("Failed creating order:", err);
    return [];
  }
}

export const INITIAL_WATCHLIST_IDS = [];

export function getWatchlistIds() {
  try {
    const saved = JSON.parse(localStorage.getItem(acctKey("revalora_watchlist_ids")) || "null");
    if (saved && Array.isArray(saved)) {
      return saved.map((id) => Number(id) || id);
    }
  } catch (err) {
    console.warn("Failed reading watchlist:", err);
  }
  return [];
}

export function toggleWatchlistId(materialId) {
  const numId = Number(materialId) || materialId;
  const current = getWatchlistIds();
  const exists = current.includes(numId);
  const updated = exists ? current.filter((id) => id !== numId) : [...current, numId];
  try {
    localStorage.setItem(acctKey("revalora_watchlist_ids"), JSON.stringify(updated));
    window.dispatchEvent(new Event("revalora_watchlist_updated"));
  } catch (err) {
    console.error("Failed saving watchlist:", err);
  }
  return updated;
}

export const INITIAL_ADMIN_PROMOTIONS = [];

export function getMarketplacePromotions() {
  try {
    const promos = JSON.parse(localStorage.getItem("revalora_admin_promotions") || "null");
    if (promos && Array.isArray(promos)) {
      return promos;
    }
  } catch (err) {
    console.warn("Failed reading promotions:", err);
  }
  return INITIAL_ADMIN_PROMOTIONS;
}

export function saveMarketplacePromotions(promotions) {
  try {
    localStorage.setItem("revalora_admin_promotions", JSON.stringify(promotions));
    window.dispatchEvent(new Event("revalora_promos_updated"));
  } catch (err) {
    console.error("Failed saving promotions:", err);
  }
}

export const INITIAL_NOTIFICATIONS = [];

export function getMarketplaceNotifications() {
  try {
    const saved = JSON.parse(localStorage.getItem(acctKey("revalora_notifications")) || "null");
    if (saved && Array.isArray(saved)) {
      return saved;
    }
  } catch (err) {
    console.warn("Failed reading notifications:", err);
  }
  return [];
}

export function saveMarketplaceNotifications(notifs) {
  try {
    localStorage.setItem(acctKey("revalora_notifications"), JSON.stringify(notifs));
    window.dispatchEvent(new Event("revalora_notifs_updated"));
  } catch (err) {
    console.error("Failed saving notifications:", err);
  }
}

export function addMarketplaceNotification(newNotif) {
  const existing = getMarketplaceNotifications();
  const created = {
    id: "NOTIF-" + Date.now(),
    timestamp: Date.now(),
    time: "Just now",
    read: false,
    ...newNotif,
  };
  const updated = [created, ...existing];
  saveMarketplaceNotifications(updated);
  try {
    window.dispatchEvent(new CustomEvent("revalora_live_toast", { detail: created }));
  } catch {

  }
  return updated;
}

export function markAllNotificationsRead() {
  const existing = getMarketplaceNotifications();
  const updated = existing.map((n) => ({ ...n, read: true }));
  saveMarketplaceNotifications(updated);
  return updated;
}

export const INITIAL_SELLER_THREADS = [];

export function getSellerMessageThreads() {
  try {
    const saved = JSON.parse(localStorage.getItem(acctKey("revalora_seller_threads")) || "null");
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
  } catch (err) {
    console.warn("Failed reading seller threads:", err);
  }
  return [];
}

export function saveSellerMessageThreads(threads) {
  try {
    localStorage.setItem(acctKey("revalora_seller_threads"), JSON.stringify(threads));
    window.dispatchEvent(new Event("revalora_threads_updated"));
  } catch (err) {
    console.error("Failed saving seller threads:", err);
  }
}

export function appendBuyerMessageToSellerInbox({ material, buyerName = "Marketplace Buyer", text }) {
  const targetSellerId = material?.seller?.id ?? material?.sellerId;
  const targetSellerEmail = material?.seller?.email ?? material?.sellerEmail;
  const sellerScope = String(targetSellerId ?? targetSellerEmail ?? getAccountScope()).toLowerCase();
  const threadKey = `revalora_seller_threads__${sellerScope}`;

  let threads = [];
  try {
    const saved = JSON.parse(localStorage.getItem(threadKey) || "null");
    if (Array.isArray(saved)) threads = saved;
  } catch {}

  const matName = material?.name || "General Material Inquiry";
  const matId = material?.id || "general";
  const existingIdx = threads.findIndex((t) => t.materialId === matId || t.material === matName);

  const newMsg = { from: "buyer", text, time: "Just now" };

  let updated;
  if (existingIdx > -1) {
    const target = threads[existingIdx];
    const updatedThread = {
      ...target,
      time: "Just now",
      unread: true,
      resolved: false,
      thread: [...target.thread, newMsg],
    };
    updated = [updatedThread, ...threads.filter((_, idx) => idx !== existingIdx)];
  } else {
    const newThread = {
      id: "THR-" + Date.now(),
      materialId: matId,
      buyer: buyerName,
      avatar: "🛒",
      material: matName,
      time: "Just now",
      unread: true,
      resolved: false,
      thread: [newMsg],
    };
    updated = [newThread, ...threads];
  }

  try {
    localStorage.setItem(threadKey, JSON.stringify(updated));
    window.dispatchEvent(new Event("revalora_threads_updated"));
  } catch {}

  const sellerId = targetSellerId || 2;
  api
    .sendMessage({
      seller_id: sellerId,
      material_id: typeof matId === "number" ? matId : null,
      material_title: matName,
      text,
    })
    .catch((e) => console.warn("Failed syncing message to backend:", e));

  return updated;
}

export const INITIAL_SELLER_REVIEWS = [];

export function getSellerReviews() {
  try {
    const saved = JSON.parse(localStorage.getItem(acctKey("revalora_seller_reviews")) || "null");
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
  } catch (err) {
    console.warn("Failed reading reviews:", err);
  }
  return [];
}

export function saveSellerReviews(reviews) {
  try {
    localStorage.setItem(acctKey("revalora_seller_reviews"), JSON.stringify(reviews));
  } catch (err) {
    console.error("Failed saving reviews:", err);
  }
}

export function addSellerReview(newReview) {
  const existing = getSellerReviews();
  const created = {
    id: "REVW-" + Date.now(),
    avatar: "🛒",
    date: new Date().toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" }),
    reply: "",
    ...newReview,
  };
  const updated = [created, ...existing];
  saveSellerReviews(updated);

  api
    .createReview({
      seller_id: newReview.sellerId || 2,
      rating: newReview.rating || 5,
      comment: newReview.text || newReview.comment || "",
      material_title: newReview.material || "",
    })
    .catch((e) => console.warn("Failed syncing review to backend:", e));

  return updated;
}

export function getCurrentUser() {
  try {
    const saved = JSON.parse(localStorage.getItem("revalora_current_user") || "null");
    return saved;
  } catch {
    return null;
  }
}

export function getAccountScope() {
  const u = getCurrentUser();
  return u ? String(u.id ?? u.email ?? "guest").toLowerCase() : "guest";
}

export function isSeededAccount() {
  return false;
}

export function acctKey(baseKey) {
  return scopedKey(baseKey);
}

export function scopedKey(baseKey) {
  return `${baseKey}__${getAccountScope()}`;
}

export function resetUserAccountData(userObj) {
  try {
    const scopes = new Set();
    if (userObj?.id !== undefined && userObj?.id !== null) scopes.add(String(userObj.id).toLowerCase());
    if (userObj?.email) scopes.add(String(userObj.email).toLowerCase());
    scopes.add(getAccountScope());

    const baseKeys = [
      "revalora_orders",
      "revalora_watchlist_ids",
      "revalora_notifications",
      "revalora_seller_threads",
      "revalora_seller_reviews",
      "revalora_seller_payout_account",
      "revalora_seller_withdrawals",
      "revalora_seller_profile",
      "revalora_buyer_profile",
      "revalora_buyer_rfqs",
      "revalora_buyer_addresses",
    ];

    baseKeys.forEach((bk) => {
      localStorage.removeItem(bk);
      scopes.forEach((sc) => {
        localStorage.removeItem(`${bk}__${sc}`);
      });
    });

    const statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
    if (userObj?.email) delete statusMap[String(userObj.email).trim().toLowerCase()];
    if (userObj?.id) delete statusMap[String(userObj.id)];
    localStorage.setItem("revalora_admin_user_statuses", JSON.stringify(statusMap));
  } catch (err) {
    console.warn("Failed resetting user account data:", err);
  }
}

export function getUserAdminStatus(emailOrId) {
  try {
    if (!emailOrId) return "Active";
    const key = String(emailOrId).trim().toLowerCase();
    const statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
    return statusMap[key] || statusMap[String(emailOrId).trim()] || "Active";
  } catch {
    return "Active";
  }
}

export function setUserAdminStatus(userObj, status) {
  try {
    const statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
    if (userObj?.email) statusMap[String(userObj.email).trim().toLowerCase()] = status;
    if (userObj?.id) statusMap[String(userObj.id)] = status;
    localStorage.setItem("revalora_admin_user_statuses", JSON.stringify(statusMap));

    const saved = JSON.parse(localStorage.getItem("revalora_registered_users") || "null");
    if (Array.isArray(saved)) {
      const updated = saved.map((u) => {
        if (
          (userObj?.email && String(u.email || "").toLowerCase() === String(userObj.email).toLowerCase()) ||
          (userObj?.id && String(u.id) === String(userObj.id))
        ) {
          return { ...u, status };
        }
        return u;
      });
      localStorage.setItem("revalora_registered_users", JSON.stringify(updated));
    }
    window.dispatchEvent(new Event("storage"));
  } catch (err) {
    console.warn("Failed setting user status:", err);
  }
}

export function deleteUserAccountByAdmin(userObj) {
  try {
    const emailLower = String(userObj?.email || "").trim().toLowerCase();
    const isTargetSuper = emailLower === "admin@revalora.lk" || userObj?.adminRole === "superadmin" || userObj?.isSuperAdmin;
    if (isTargetSuper) {
      alert("Permission Denied: Super Admin account cannot be deleted.");
      return false;
    }

    const cur = getCurrentUser();
    const isCurSuper = cur?.email?.toLowerCase() === "admin@revalora.lk" || cur?.adminRole === "superadmin";
    if (String(userObj?.role || "").toLowerCase() === "admin" && !isCurSuper) {
      alert("Permission Denied: Standard Administrators cannot delete admin accounts.");
      return false;
    }

    const statusMap = JSON.parse(localStorage.getItem("revalora_admin_user_statuses") || "{}");
    const uid = String(userObj?.id || "");
    if (emailLower) statusMap[emailLower] = "Deleted";
    if (uid) statusMap[uid] = "Deleted";
    localStorage.setItem("revalora_admin_user_statuses", JSON.stringify(statusMap));

    const saved = JSON.parse(localStorage.getItem("revalora_registered_users") || "null");
    if (Array.isArray(saved)) {
      const filtered = saved.filter(
        (u) =>
          (!emailLower || String(u.email || "").toLowerCase() !== emailLower) &&
          (!uid || String(u.id) !== uid)
      );
      localStorage.setItem("revalora_registered_users", JSON.stringify(filtered));
    }

    const mats = getMarketplaceMaterials();
    const remainingMats = mats.filter((m) => {
      const mId = String(m.sellerId ?? m.seller_id ?? m.seller?.id ?? "");
      const mEmail = String(m.sellerEmail ?? m.seller?.email ?? "").toLowerCase();
      if (uid && mId && uid === mId) return false;
      if (emailLower && mEmail && emailLower === mEmail) return false;
      return true;
    });
    saveMarketplaceMaterials(remainingMats);

    window.dispatchEvent(new Event("storage"));
    return true;
  } catch (err) {
    console.warn("Failed deleting user account locally:", err);
    return false;
  }
}

export function registerAdminBySuperAdmin(adminData) {
  try {
    const cur = getCurrentUser();
    const isSuper = cur?.email?.toLowerCase() === "admin@revalora.lk" || cur?.adminRole === "superadmin";
    if (!isSuper) {
      return { success: false, message: "Only Super Admin has privilege to add new administrators." };
    }

    const emailLower = String(adminData.email || "").trim().toLowerCase();
    if (!emailLower || !adminData.password || !adminData.name) {
      return { success: false, message: "Name, email and password are required." };
    }

    const saved = JSON.parse(localStorage.getItem("revalora_registered_users") || "[]");
    const exists = saved.some((u) => String(u.email || "").trim().toLowerCase() === emailLower);
    if (exists || emailLower === "admin@revalora.lk") {
      return { success: false, message: "An account with this email already exists." };
    }

    const newAdmin = {
      id: "ADM-" + Math.floor(1000 + Math.random() * 9000),
      name: adminData.name.trim(),
      email: emailLower,
      password: adminData.password,
      role: "admin",
      adminRole: "admin",
      isSuperAdmin: false,
      district: adminData.district || "Colombo",
      phone: adminData.phone || "+94 77 000 0000",
      business_name: adminData.business_name || "Revalora Staff Admin",
      status: "Active",
      createdDate: new Date().toISOString().slice(0, 10),
    };

    saved.push(newAdmin);
    localStorage.setItem("revalora_registered_users", JSON.stringify(saved));
    window.dispatchEvent(new Event("storage"));

    api.createAdmin({
      name: newAdmin.name,
      email: newAdmin.email,
      password: newAdmin.password,
      district: newAdmin.district,
      phone: newAdmin.phone,
      business_name: newAdmin.business_name,
    }).catch(() => {});

    return { success: true, admin: newAdmin };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

export function syncProfileToBackend(profile) {
  const u = getCurrentUser();
  if (!u?.token) return;
  api
    .updateProfile({
      name: profile.contactPerson || profile.name,
      business_name: profile.name,
      phone: profile.mobile || profile.phone,
      district: profile.district,
      avatar: profile.avatar && !String(profile.avatar).startsWith("data:") ? profile.avatar : undefined,
    })
    .catch((e) => console.warn("Profile sync failed:", e));
}

export function setCurrentUser(userObj) {
  try {
    if (!userObj) {
      localStorage.removeItem("revalora_current_user");
    } else {
      localStorage.setItem("revalora_current_user", JSON.stringify(userObj));
    }
    window.dispatchEvent(new Event("revalora_auth_updated"));
  } catch (err) {
    console.error("Failed updating user session:", err);
  }
}

const DEMO_USER_EMAILS = new Set([
  "seller@ecorecyclers.lk",
  "buyer@industries.lk",
  "contact@ecoplast.lk",
  "procurement@ceylonecopack.lk",
  "sales@kelanipaper.lk",
  "orders@lankafoundry.lk",
  "info@highlandscrap.lk",
  "hub@wayambabottles.lk",
  "buyer@pristineplastics.lk",
]);

export const INITIAL_REGISTERED_USERS = [
  {
    name: "Super Admin",
    email: "admin@revalora.lk",
    password: "password123",
    role: "admin",
    adminRole: "superadmin",
    isSuperAdmin: true,
    district: "Colombo",
    phone: "+94 78 523 3869",
  },
];

export function getRegisteredUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem("revalora_registered_users") || "null");
    if (saved && Array.isArray(saved)) {
      return saved.filter((u) => u && !DEMO_USER_EMAILS.has(String(u.email || "").toLowerCase()));
    }
  } catch {

  }
  return INITIAL_REGISTERED_USERS;
}

export function registerUserAccount(newUser) {
  if (!newUser || !newUser.email) return { ok: false, error: "Email required" };
  const users = getRegisteredUsers();
  const normalizedEmail = (newUser.email || "").trim().toLowerCase();
  if (DEMO_USER_EMAILS.has(normalizedEmail)) {
    return { ok: false, error: "Demo account skipped" };
  }
  const existingIdx = users.findIndex((u) => (u.email || "").toLowerCase() === normalizedEmail);
  const created = {
    id: newUser.id || (existingIdx > -1 ? users[existingIdx].id : `USR-${Date.now()}`),
    name: (newUser.name || newUser.business_name || "User").trim(),
    email: normalizedEmail,
    password: newUser.password || (existingIdx > -1 ? users[existingIdx].password : undefined),
    role: newUser.role || "buyer",
    district: newUser.district || "Colombo",
    phone: newUser.phone || "",
    status: newUser.status || (existingIdx > -1 ? users[existingIdx].status : "Active") || "Active",
  };
  let updated;
  if (existingIdx > -1) {
    updated = users.map((u, idx) => (idx === existingIdx ? { ...u, ...created } : u));
  } else {
    updated = [created, ...users];
  }
  try {
    localStorage.setItem("revalora_registered_users", JSON.stringify(updated));
    window.dispatchEvent(new Event("storage"));
  } catch {

  }
  return { ok: true, user: created };
}

export function authenticateUserAccount(email, password, fallbackRole) {
  const users = getRegisteredUsers();
  const normalizedEmail = (email || "").trim().toLowerCase();
  const found = users.find((u) => (u.email || "").toLowerCase() === normalizedEmail);
  if (found) {
    if (found.password && found.password !== password) {
      return { ok: false, error: "Incorrect password for this account. Please try again." };
    }
    return { ok: true, user: found };
  }
  const created = {
    name: fallbackRole === "admin" ? "Platform Admin" : fallbackRole === "seller" ? "Seller" : "Buyer",
    email: normalizedEmail || `${fallbackRole}@revalora.lk`,
    password,
    role: fallbackRole || "buyer",
    district: "Colombo",
  };
  return { ok: true, user: created };
}

export const DEFAULT_SELLER_PAYOUT_ACCOUNT = {
  payoutMethod: "Bank Transfer (CEFT / SLIPS)",
  bankName: "",
  branchName: "",
  accountHolder: "",
  accountNumber: "",
  walletId: "",
  autoPayout: false,
  settlementSchedule: "Manual Admin Bank Transfer upon Seller Request",
};

export const INITIAL_SELLER_WITHDRAWALS = [];

export function getSellerPayoutAccount() {
  try {
    const saved = JSON.parse(localStorage.getItem(acctKey("revalora_seller_payout_account")) || "null");
    if (saved && typeof saved === "object") {
      return { ...DEFAULT_SELLER_PAYOUT_ACCOUNT, ...saved };
    }
  } catch (err) {
    console.warn("Failed reading seller payout account:", err);
  }
  return { ...DEFAULT_SELLER_PAYOUT_ACCOUNT };
}

export function saveSellerPayoutAccount(account) {
  try {
    const merged = { ...DEFAULT_SELLER_PAYOUT_ACCOUNT, ...account };
    localStorage.setItem(acctKey("revalora_seller_payout_account"), JSON.stringify(merged));
    return merged;
  } catch (err) {
    console.error("Failed saving seller payout account:", err);
    return account;
  }
}

export function getSellerWithdrawals() {
  try {
    const u = getCurrentUser();
    if (u?.role === "admin") {
      const seen = new Set();
      const allWithdrawals = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k === "revalora_seller_withdrawals" || k.startsWith("revalora_seller_withdrawals__"))) {
          try {
            const list = JSON.parse(localStorage.getItem(k) || "null");
            if (Array.isArray(list)) {
              list.forEach((w) => {
                if (w && w.id && !seen.has(w.id)) {
                  seen.add(w.id);
                  allWithdrawals.push(w);
                }
              });
            }
          } catch {}
        }
      }
      return allWithdrawals;
    }

    const saved = JSON.parse(localStorage.getItem(acctKey("revalora_seller_withdrawals")) || "null");
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
  } catch (err) {
    console.warn("Failed reading seller withdrawals:", err);
  }
  return [];
}

export function saveSellerWithdrawal(withdrawal) {
  try {
    const existing = getSellerWithdrawals();
    const updated = [withdrawal, ...existing];
    localStorage.setItem(acctKey("revalora_seller_withdrawals"), JSON.stringify(updated));
    addMarketplaceNotification({
      title: `Payout Request Submitted (${withdrawal.id})`,
      desc: `Seller requested Rs. ${Number(withdrawal.amount).toLocaleString()} (97% net) to ${withdrawal.method}. Awaiting Admin manual payment.`,
      type: "payout",
      link: "/admin-dashboard",
      icon: "📤",
    });

    api.requestPayout({
      amount: withdrawal.amount,
      bank_name: withdrawal.bankName || withdrawal.method || "Bank",
      account_no: withdrawal.accountNo || withdrawal.accountNumber || "N/A",
      account_holder: withdrawal.accountHolder || "Seller",
      branch: withdrawal.branch || withdrawal.branchName || "Branch",
    })
      .then((res) => {
        if (res?.ok && res.data?.data?.id) {
          const next = getSellerWithdrawals().map((w) =>
            w.id === withdrawal.id ? { ...w, dbId: res.data.data.id } : w
          );
          localStorage.setItem(acctKey("revalora_seller_withdrawals"), JSON.stringify(next));
        }
      })
      .catch((e) => console.warn("Failed saving withdrawal to backend:", e));

    window.dispatchEvent(new Event("storage"));
    return updated;
  } catch (err) {
    console.error("Failed saving seller withdrawal:", err);
    return [];
  }
}

export function updateSellerWithdrawal(id, patch) {
  try {
    let target = null;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k === "revalora_seller_withdrawals" || k.startsWith("revalora_seller_withdrawals__"))) {
        try {
          const list = JSON.parse(localStorage.getItem(k) || "null");
          if (Array.isArray(list) && list.some((w) => w && w.id === id)) {
            const nextList = list.map((w) => {
              if (w.id === id) {
                target = { ...w, ...patch };
                return target;
              }
              return w;
            });
            localStorage.setItem(k, JSON.stringify(nextList));
          }
        } catch {

        }
      }
    }

    const existing = getSellerWithdrawals();
    const updated = existing.map((w) => {
      if (w.id === id) {
        target = { ...w, ...patch };
        return target;
      }
      return w;
    });
    localStorage.setItem("revalora_seller_withdrawals", JSON.stringify(updated));
    if (!getCurrentUser() || getCurrentUser()?.role !== "admin") {
      localStorage.setItem(acctKey("revalora_seller_withdrawals"), JSON.stringify(updated));
    }
    if (target) {
      addMarketplaceNotification({
        title: `Seller Payout ${target.status} (${id})`,
        desc:
          target.status === "Paid"
            ? `Admin manually transferred Rs. ${Number(target.amount).toLocaleString()} via ${target.adminTransferMethod || target.method} (Ref: ${target.reference}).`
            : `Payout request ${id} status updated to ${target.status}.`,
        type: "payout",
        link: "/seller-payouts",
        icon: target.status === "Paid" ? "💸" : "🔄",
      });
    }

    const backendId = target?.dbId || id;
    if (patch && patch.status && /^\d+$/.test(String(backendId))) {
      api.updatePayoutStatus(backendId, patch.status.toLowerCase()).catch((e) => console.warn("Failed updating payout on backend:", e));
    }

    window.dispatchEvent(new Event("storage"));
    return updated;
  } catch (err) {
    console.error("Failed updating seller withdrawal:", err);
    return [];
  }
}

export function calculateEcoImpact(orders = []) {
  const validOrders = orders.filter((o) => o.status !== "Cancelled");
  const totalKg = validOrders.reduce((s, o) => s + (Number(o.qty) || 0), 0);
  const co2SavedKg = Math.round(totalKg * 1.65);
  const treesSaved = Math.max(1, Math.round(totalKg / 58));
  const waterSavedLiters = Math.round(totalKg * 14);
  const energySavedKwh = Math.round(totalKg * 4.2);
  return {
    totalKg,
    co2SavedKg,
    treesSaved,
    waterSavedLiters,
    energySavedKwh,
    orderCount: validOrders.length,
  };
}

export function printReceiptDocument({
  title = "Official Transaction Receipt",
  subtitle = "Revalora.lk Verified Circular Economy Marketplace",
  refId = "REV-0000",
  date = new Date().toLocaleDateString("en-GB"),
  status = "PAID ONLINE",
  rows = [],
  totalLabel = "Total Amount",
  totalValue = "Rs. 0",
  footerNote = "This is a computer-generated official receipt & weighbridge gate pass issued by Revalora.lk.",
}) {
  const win = window.open("", "_blank", "width=780,height=860");
  if (!win) {
    window.print();
    return;
  }
  const rowsHtml = rows
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">${r.label}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;font-size:13px;text-align:right;">${r.value}</td>
      </tr>`
    )
    .join("");

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>${title} - ${refId}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 32px; color: #0f172a; }
    .card { max-width: 660px; margin: 0 auto; background: #fff; border: 2px solid #166534; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); }
    .hd { background: linear-gradient(135deg, #0f291a, #166534); color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; }
    .hd h1 { margin: 0; font-size: 20px; }
    .hd p { margin: 4px 0 0; font-size: 12px; opacity: 0.85; }
    .badge { background: #dcfce7; color: #166534; font-weight: 800; padding: 6px 12px; border-radius: 999px; font-size: 11px; letter-spacing: 0.5px; }
    .bd { padding: 24px 28px; }
    .meta { display: flex; justify-content: space-between; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 12px 16px; margin-bottom: 18px; font-size: 12.5px; }
    table { width: 100%; border-collapse: collapse; }
    .total-bar { margin-top: 16px; background: #0f291a; color: #fff; padding: 14px 18px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; font-size: 16px; font-weight: 800; }
    .ft { padding: 16px 28px 24px; text-align: center; font-size: 11.5px; color: #64748b; border-top: 1px dashed #cbd5e1; }
    @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="hd">
      <div>
        <h1>♻️ Revalora.lk — ${title}</h1>
        <p>${subtitle}</p>
      </div>
      <span class="badge">✓ ${status}</span>
    </div>
    <div class="bd">
      <div class="meta">
        <div><strong>Document Ref:</strong> ${refId}</div>
        <div><strong>Issued Date:</strong> ${date}</div>
        <div><strong>Gate Pass Code:</strong> GP-${String(refId).replace(/[^0-9A-Z]/gi, "").slice(-5)}</div>
      </div>
      <table>${rowsHtml}</table>
      <div class="total-bar">
        <span>${totalLabel}</span>
        <span>${totalValue}</span>
      </div>
    </div>
    <div class="ft">
      <p style="margin:0 0 10px;">${footerNote}</p>
      <button class="no-print" onclick="window.print()" style="background:#166534;color:#fff;border:none;padding:10px 22px;border-radius:8px;font-weight:700;cursor:pointer;">🖨️ Print / Save as PDF</button>
    </div>
  </div>
  <script>setTimeout(() => window.print(), 350);</script>
</body>
</html>`);
  win.document.close();
}

export function printEcoCertificate({
  entityName = "Ceylon EcoPack Industries Ltd",
  roleLabel = "Verified Circular Economy Partner",
  certId = "CERT-ECO-" + new Date().getFullYear() + "-8841",
  totalKg = 4200,
  co2SavedKg = 6930,
  treesSaved = 72,
  waterSavedLiters = 58800,
  energySavedKwh = 17640,
}) {
  const win = window.open("", "_blank", "width=860,height=720");
  if (!win) {
    window.print();
    return;
  }
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Revalora Green Impact Certificate - ${entityName}</title>
  <style>
    body { font-family: 'Segoe UI', Georgia, serif; background: #f0fdf4; margin: 0; padding: 28px; color: #0f291a; }
    .cert { max-width: 760px; margin: 0 auto; background: #ffffff; border: 8px double #166534; border-radius: 18px; padding: 36px 42px; text-align: center; box-shadow: 0 18px 40px rgba(22,101,52,0.12); position: relative; }
    .eyebrow { font-family: sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 2.5px; color: #15803d; text-transform: uppercase; }
    h1 { font-size: 28px; margin: 8px 0 4px; color: #064e3b; }
    .sub { font-size: 13px; color: #475569; margin-bottom: 20px; font-family: sans-serif; }
    .recipient { font-size: 26px; font-weight: 800; color: #166534; border-bottom: 2px solid #bbf7d0; display: inline-block; padding: 4px 28px 8px; margin: 6px 0 14px; font-family: sans-serif; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 22px 0; font-family: sans-serif; }
    .metric { background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 12px; padding: 14px 10px; }
    .metric strong { display: block; font-size: 20px; color: #166534; }
    .metric span { font-size: 11px; color: #475569; font-weight: 600; }
    .sigs { display: flex; justify-content: space-between; align-items: center; margin-top: 28px; padding-top: 18px; border-top: 1px solid #e2e8f0; font-family: sans-serif; font-size: 12px; color: #475569; }
    @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="cert">
    <div class="eyebrow">♻️ REVALORA.LK NATIONAL CIRCULAR ECONOMY INITIATIVE · SRI LANKA</div>
    <h1>Certificate of Environmental Impact</h1>
    <p class="sub">This official Green Certificate is proudly presented to</p>
    <div class="recipient">${entityName}</div>
    <p style="font-size:13.5px;color:#334155;max-width:600px;margin:0 auto;line-height:1.6;font-family:sans-serif;">
      In recognition of verified circular material recovery and sustainable industrial recycling as a <strong>${roleLabel}</strong> on Revalora.lk, diverting valuable resources from Sri Lankan landfills.
    </p>
    <div class="grid">
      <div class="metric"><strong>${Number(totalKg).toLocaleString()} kg</strong><span>Recycled Material</span></div>
      <div class="metric"><strong>${Number(co2SavedKg).toLocaleString()} kg</strong><span>CO₂ Emissions Offset</span></div>
      <div class="metric"><strong>${Number(treesSaved).toLocaleString()} 🌲</strong><span>Trees Equivalent Saved</span></div>
      <div class="metric"><strong>${Number(waterSavedLiters).toLocaleString()} L</strong><span>Industrial Water Saved</span></div>
    </div>
    <div class="sigs">
      <div style="text-align:left;"><strong>Certificate ID:</strong> ${certId}<br/><strong>Issued Date:</strong> ${today}</div>
      <div><strong>Verified by Revalora.lk Sustainability Board</strong><br/>CEA &amp; ISO Circular Compliance</div>
    </div>
    <div class="no-print" style="margin-top:20px;">
      <button onclick="window.print()" style="background:#166534;color:#fff;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;">🖨️ Print / Download PDF Certificate</button>
    </div>
  </div>
  <script>setTimeout(() => window.print(), 350);</script>
</body>
</html>`);
  win.document.close();
}

export function compressImageFile(file, maxWidth = 1280, quality = 0.78) {
  return new Promise((resolve) => {
    if (!file) {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawDataUrl = typeof ev.target?.result === "string" ? ev.target.result : "";
      if (!rawDataUrl) {
        resolve("");
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement("canvas");
      canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL("image/jpeg", quality);
          resolve(compressed || rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export function getAllSupportTickets() {
  try {
    const saved = JSON.parse(localStorage.getItem("revalora_support_tickets") || "null");
    if (saved && Array.isArray(saved)) {
      return saved;
    }
  } catch (err) {
    console.warn("Failed reading support tickets:", err);
  }
  return [];
}

export function saveAllSupportTickets(tickets) {
  try {
    localStorage.setItem("revalora_support_tickets", JSON.stringify(tickets));
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new Event("revalora_support_updated"));
  } catch (err) {
    console.error("Failed saving support tickets:", err);
  }
}

export function getUserSupportTickets() {
  const u = getCurrentUser();
  if (!u) return [];
  const uid = String(u.id ?? "").trim();
  const uEmail = String(u.email ?? "").trim().toLowerCase();
  return getAllSupportTickets().filter((t) => {
    const tId = String(t.userId ?? "").trim();
    const tEmail = String(t.userEmail ?? "").trim().toLowerCase();
    if (uid && tId && uid === tId) return true;
    if (uEmail && tEmail && uEmail === tEmail) return true;
    return false;
  });
}

export function createSupportTicket({ subject, category = "General Inquiry", priority = "Medium", message }) {
  const u = getCurrentUser() || {};
  const roleLabel = String(u.role || "buyer").toLowerCase() === "seller" ? "Seller" : "Buyer";
  const userName = u.business_name || u.name || `${roleLabel} Account`;
  const nowStr = new Date().toLocaleString("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const created = {
    id: "TCK-" + Math.floor(1000 + Math.random() * 9000),
    userId: u.id || "",
    userEmail: u.email || "",
    user: userName,
    userRole: roleLabel,
    category,
    subject: subject.trim(),
    priority,
    status: "Open",
    assignedTo: "Admin Support Desk",
    createdDate: new Date().toISOString().slice(0, 10),
    message: message.trim(),
    replies: [
      {
        author: userName,
        senderRole: roleLabel.toLowerCase(),
        message: message.trim(),
        date: nowStr,
      },
    ],
  };
  const all = getAllSupportTickets();
  const updated = [created, ...all];
  saveAllSupportTickets(updated);
  return created;
}

export function appendSupportChatReply(ticketId, text, senderRole = "user") {
  const trimmed = String(text || "").trim();
  if (!trimmed) return getAllSupportTickets();
  const u = getCurrentUser() || {};
  const isAdmin = senderRole === "admin" || String(u.role || "").toLowerCase() === "admin";
  const authorName = isAdmin
    ? "Revalora Admin Support"
    : u.business_name || u.name || "User";
  const nowStr = new Date().toLocaleString("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const all = getAllSupportTickets();
  const updated = all.map((t) => {
    if (t.id === ticketId) {
      const prevReplies = Array.isArray(t.replies) && t.replies.length > 0
        ? t.replies
        : t.message
        ? [{ author: t.user || "User", senderRole: (t.userRole || "buyer").toLowerCase(), message: t.message, date: t.createdDate }]
        : [];
      return {
        ...t,
        status: isAdmin && t.status === "Open" ? "In Progress" : (!isAdmin && t.status === "Closed" ? "Open" : t.status),
        replies: [
          ...prevReplies,
          {
            author: authorName,
            senderRole: isAdmin ? "admin" : (t.userRole || "buyer").toLowerCase(),
            message: trimmed,
            date: nowStr,
          },
        ],
      };
    }
    return t;
  });
  saveAllSupportTickets(updated);
  return updated;
}

export function updateSupportTicketStatus(ticketId, status, assignedTo) {
  const all = getAllSupportTickets();
  const updated = all.map((t) =>
    t.id === ticketId
      ? {
          ...t,
          status: status || t.status,
          assignedTo: assignedTo !== undefined ? assignedTo : t.assignedTo,
        }
      : t
  );
  saveAllSupportTickets(updated);
  return updated;
}
