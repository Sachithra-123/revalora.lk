

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export function getAuthToken() {
  try {
    const user = JSON.parse(localStorage.getItem("revalora_current_user") || "null");
    return user?.token || localStorage.getItem("revalora_token") || null;
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem("revalora_token", token);
  } else {
    localStorage.removeItem("revalora_token");
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAuthToken();

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    console.warn(`[API] Error contacting backend at ${url}:`, err);
    return { ok: false, error: err.message, networkError: true };
  }
}

export const api = {

  async login(email, password) {
    return request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  async googleLogin(credential, role = "buyer") {
    return request("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential, role }),
    });
  },

  async register(userData) {
    return request("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  },

  async getProfile() {
    return request("/auth/profile");
  },

  async updateProfile(profileData) {
    return request("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(profileData),
    });
  },

  async getMaterials(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/materials${query ? `?${query}` : ""}`);
  },

  async getMaterial(id) {
    return request(`/materials/${id}`);
  },

  async createMaterial(materialData) {
    return request("/materials", {
      method: "POST",
      body: JSON.stringify(materialData),
    });
  },

  async updateMaterial(id, materialData) {
    return request(`/materials/${id}`, {
      method: "PUT",
      body: JSON.stringify(materialData),
    });
  },

  async deleteMaterial(id) {
    return request(`/materials/${id}`, {
      method: "DELETE",
    });
  },

  async getOrders() {
    return request("/orders");
  },

  async createOrder(orderData) {
    return request("/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    });
  },

  async updateOrderStatus(id, status) {
    return request(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  async getThreads() {
    return request("/messages/threads");
  },

  async sendMessage(messageData) {
    return request("/messages", {
      method: "POST",
      body: JSON.stringify(messageData),
    });
  },

  async getSellerReviews(sellerId) {
    return request(`/reviews/${sellerId}`);
  },

  async createReview(reviewData) {
    return request("/reviews", {
      method: "POST",
      body: JSON.stringify(reviewData),
    });
  },

  async getPromotions() {
    return request("/promotions");
  },

  async getAdminOverview() {
    return request("/admin/overview");
  },

  async getAdminUsers() {
    return request("/admin/users");
  },

  async getAdminList() {
    return request("/admin/admins");
  },

  async createAdmin(adminData) {
    return request("/admin/create-admin", {
      method: "POST",
      body: JSON.stringify(adminData),
    });
  },

  async updateAdminUserStatus(id, status) {
    return request(`/admin/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  async deleteAdminUser(id) {
    return request(`/admin/users/${id}`, {
      method: "DELETE",
    });
  },

  async getPayouts() {
    return request("/payouts");
  },

  async requestPayout(payoutData) {
    return request("/payouts", {
      method: "POST",
      body: JSON.stringify(payoutData),
    });
  },

  async updatePayoutStatus(id, status) {
    return request(`/payouts/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  async getPaymentConfig() {
    return request("/payment/config");
  },

  async createPayHereHash(paymentData) {
    return request("/payment/payhere-hash", {
      method: "POST",
      body: JSON.stringify(paymentData),
    });
  },

  async processGPayPayment(paymentData) {
    return request("/payment/gpay-process", {
      method: "POST",
      body: JSON.stringify(paymentData),
    });
  },
};
