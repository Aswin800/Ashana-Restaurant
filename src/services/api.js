import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

if (API_BASE_URL.includes('localhost') && window.location.hostname !== 'localhost') {
  console.warn("WARNING: The frontend is deployed, but API_BASE_URL is pointing to localhost! Please configure VITE_API_BASE_URL in Vercel settings.");
}

// Create Axios Instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Axios Request Interceptor to attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ashana_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Axios Response Interceptor to handle session expiration
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear expired credentials and log user out
      localStorage.removeItem('ashana_token');
      localStorage.removeItem('ashana_user');
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register') && window.location.pathname !== '/') {
        window.location.href = '/login?expired=true';
      }
    }
    return Promise.reject(error.response ? error.response.data : { message: 'Network connection issue' });
  }
);

// ==========================================
// 1. AUTHENTICATION SERVICES
// ==========================================
export const register = async (userData) => {
  const data = await apiClient.post('/auth/register', userData);
  if (data.token) {
    localStorage.setItem('ashana_token', data.token);
    localStorage.setItem('ashana_user', JSON.stringify(data.user));
  }
  return data;
};

export const login = async (credentials) => {
  const data = await apiClient.post('/auth/login', credentials);
  if (data.token) {
    localStorage.setItem('ashana_token', data.token);
    localStorage.setItem('ashana_user', JSON.stringify(data.user));
  }
  return data;
};

export const logout = () => {
  localStorage.removeItem('ashana_token');
  localStorage.removeItem('ashana_user');
  window.location.href = '/';
};

export const getMe = async () => {
  return await apiClient.get('/auth/me');
};

export const updateProfile = async (profileData) => {
  const data = await apiClient.put('/auth/me', profileData);
  if (data.user) {
    localStorage.setItem('ashana_user', JSON.stringify(data.user));
  }
  return data;
};

// ==========================================
// 2. DISHES & MENU SERVICES
// ==========================================
export const getDishes = async () => {
  const data = await apiClient.get('/menu');
  return data.menu; // Backend returns { success, count, menu }
};

export const getFilteredDishes = async (filters = {}) => {
  const dishes = await getDishes();
  let result = [...dishes];

  // Apply filters locally on retrieved data for real-time responsiveness
  if (filters.category && filters.category !== 'All') {
    const catSearch = filters.category.toLowerCase();
    if (catSearch === 'sweets-desserts') {
      result = result.filter(d => {
        const c = d.category.toLowerCase();
        return c === 'sweet' || c === 'dessert';
      });
    } else {
      result = result.filter(d => d.category.toLowerCase() === catSearch);
    }
  }
  return result;
};

// ==========================================
// 3. SEATING RESERVATIONS SERVICES
// ==========================================
export const getAvailableTables = async (date, time, guests) => {
  return await apiClient.get('/bookings/available-tables', {
    params: { date, time, guests }
  });
};

export const initiateBooking = async (bookingData) => {
  return await apiClient.post('/bookings/reserve', bookingData);
};

export const verifyPayment = async (paymentDetails) => {
  return await apiClient.post('/bookings/verify-payment', paymentDetails);
};

export const getMyBookings = async () => {
  return await apiClient.get('/bookings/history');
};

export const cancelBooking = async (bookingId) => {
  return await apiClient.post(`/bookings/cancel/${bookingId}`);
};

// ==========================================
// 4. COMPLAINTS & TICKETS SERVICES
// ==========================================
export const createReport = async (reportData) => {
  return await apiClient.post('/reports', reportData);
};

export const getMyReports = async () => {
  return await apiClient.get('/reports/my-reports');
};

// ==========================================
// 5. ADMIN CONTROL PANEL SERVICES
// ==========================================
export const getAdminStats = async () => {
  return await apiClient.get('/admin/stats');
};

export const getAdminCharts = async () => {
  return await apiClient.get('/admin/charts');
};

export const getAdminTables = async () => {
  return await apiClient.get('/admin/tables');
};

export const createAdminTable = async (tableData) => {
  return await apiClient.post('/admin/tables', tableData);
};

export const updateAdminTable = async (id, tableData) => {
  return await apiClient.put(`/admin/tables/${id}`, tableData);
};

export const deleteAdminTable = async (id) => {
  return await apiClient.delete(`/admin/tables/${id}`);
};

export const getAllReports = async () => {
  return await apiClient.get('/reports');
};

export const updateReportStatus = async (id, status) => {
  return await apiClient.put(`/reports/${id}`, { status });
};

export const getAdminAuditLogs = async () => {
  return await apiClient.get('/admin/audit-logs');
};

// Admin Menu Management
export const createFoodItem = async (foodData) => {
  return await apiClient.post('/menu', foodData);
};

export const updateFoodItem = async (id, foodData) => {
  return await apiClient.put(`/menu/${id}`, foodData);
};

export const deleteFoodItem = async (id) => {
  return await apiClient.delete(`/menu/${id}`);
};

// ==========================================
// 6. PASSWORD RECOVERY SERVICES
// ==========================================
export const forgotPassword = async (email) => {
  return await apiClient.post('/auth/forgot-password', { email });
};

export const resetPassword = async (token, password) => {
  return await apiClient.post(`/auth/reset-password/${token}`, { password });
};

// ==========================================
// 7. DYNAMIC GALLERY SERVICES
// ==========================================
export const getGallery = async () => {
  return await apiClient.get('/gallery');
};

export const createGalleryItem = async (formData) => {
  // Support image upload via FormData
  return await apiClient.post('/gallery', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const deleteGalleryItem = async (id) => {
  return await apiClient.delete(`/gallery/${id}`);
};

// ==========================================
// 8. CUSTOMER REVIEWS SERVICES
// ==========================================
export const getReviews = async () => {
  return await apiClient.get('/reviews');
};

export const createReview = async (reviewData) => {
  return await apiClient.post('/reviews', reviewData);
};

export const deleteReview = async (id) => {
  return await apiClient.delete(`/reviews/${id}`);
};

// ==========================================
// 9. CLIENT NOTIFICATIONS SERVICES
// ==========================================
export const getNotifications = async () => {
  return await apiClient.get('/notifications');
};

export const markNotificationsRead = async () => {
  return await apiClient.put('/notifications/read');
};

// ==========================================
// 10. EXPANDED ADMIN CONTROLS
// ==========================================
export const getAdminPayments = async () => {
  return await apiClient.get('/admin/payments');
};

export const approveAdminPayment = async (bookingId) => {
  return await apiClient.post(`/admin/payments/${bookingId}/approve`);
};

export const rejectAdminPayment = async (bookingId) => {
  return await apiClient.post(`/admin/payments/${bookingId}/reject`);
};

export const verifyBookingQR = async (code) => {
  return await apiClient.post('/admin/verify-booking', { code });
};

// ==========================================
// 11. NEW SERVICES (EXTENSIONS)
// ==========================================
// Chatbot service
export const queryChatbot = async (message) => {
  return await apiClient.post('/chatbot', { message });
};

// 2FA services
export const verify2FA = async (userId, otp) => {
  return await apiClient.post('/auth/verify-2fa', { userId, otp });
};

export const resend2FA = async (userId) => {
  return await apiClient.post('/auth/resend-2fa', { userId });
};

export const toggle2FA = async (enable) => {
  return await apiClient.post('/auth/toggle-2fa', { enable });
};

// Devices logs
export const getMyDevices = async () => {
  return await apiClient.get('/auth/devices');
};

// Referral logs
export const getMyReferrals = async () => {
  return await apiClient.get('/auth/referrals');
};

// Settings
export const getSystemSettings = async () => {
  return await apiClient.get('/admin/settings');
};

export const updateSystemSettings = async (settings) => {
  return await apiClient.put('/admin/settings', { settings });
};

// Locked users
export const getLockedUsers = async () => {
  return await apiClient.get('/admin/locked-users');
};

export const unlockUser = async (id) => {
  return await apiClient.post(`/admin/users/${id}/unlock`);
};

// Orders
export const createOrder = async (orderData) => {
  return await apiClient.post('/orders', orderData);
};

export const verifyOrderPayment = async (paymentData) => {
  return await apiClient.post('/orders/verify-payment', paymentData);
};

export const getMyOrders = async () => {
  return await apiClient.get('/orders/my-orders');
};

export const getActiveOrders = async () => {
  return await apiClient.get('/orders/active');
};

export const updateOrderStatus = async (id, statusData) => {
  return await apiClient.put(`/orders/${id}/status`, statusData);
};

export const approveOrderPayment = async (id) => {
  return await apiClient.post(`/orders/${id}/approve-payment`);
};

// Document Export Helper
export const exportReportUrl = (format, type, filters = {}) => {
  const token = localStorage.getItem('ashana_token');
  const params = new URLSearchParams({ format, type, ...filters });
  return `${API_BASE_URL}/admin/export?${params.toString()}&token=${token}`;
};

