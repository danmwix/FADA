
import axios from 'axios'

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach JWT access token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Handle expired JWT access tokens
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry
    ) {
      original._retry = true

      const refresh = localStorage.getItem('refresh_token')

      if (refresh) {
        try {
          const res = await axios.post(
            `${API_BASE}/auth/token/refresh/`,
            { refresh }
          )

          localStorage.setItem('access_token', res.data.access)

          original.headers = original.headers || {}
          original.headers.Authorization = `Bearer ${res.data.access}`

          return api(original)
        } catch (refreshError) {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          localStorage.removeItem('user')

          window.location.href = '/login'
        }
      }
    }

    return Promise.reject(error)
  }
)

// ==========================================
// AUTHENTICATION
// ==========================================

export const authAPI = {
  register: (data) => api.post('/auth/register/', data),

  login: (data) => api.post('/auth/login/', data),

  logout: (refresh) =>
    api.post('/auth/logout/', { refresh }),

  me: () => api.get('/auth/me/'),

  profile: () => api.get('/auth/profile/'),

  updateProfile: (data) =>
    api.patch('/auth/profile/', data),

  motherByRegistration: (reg) =>
    api.get('/auth/mothers/by-registration/', {
      params: {
        registration_number: reg,
      },
    }),
}

// ==========================================
// ULTRASOUND
// ==========================================

export const ultrasoundAPI = {
  list: () => api.get('/ultrasound/scans/'),

  create: (formData) =>
    api.post('/ultrasound/scans/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  get: (id) =>
    api.get(`/ultrasound/scans/${id}/`),

  analyze: (id) =>
    api.post(`/ultrasound/scans/${id}/analyze/`),
}

// ==========================================
// REPORTS
// ==========================================

export const reportsAPI = {
  // List all reports
  list: () => api.get('/reports/'),

  // Create a report
  create: (data) =>
    api.post('/reports/', data),

  // Retrieve a specific report
  get: (id) =>
    api.get(`/reports/${id}/`),

  // Send report to a mother
  send: (id, motherId, registrationNumber = '') =>
    api.post(`/reports/${id}/send/`, {
      ...(motherId ? { mother_id: motherId } : {}),
      ...(registrationNumber
        ? { registration_number: registrationNumber }
        : {}),
    }),

  // Download report as PDF
  downloadPdf: (id) =>
    api.get(`/reports/${id}/pdf/`, {
      responseType: 'blob',
    }),

  // Mother-specific reports
  motherReports: () =>
    api.get('/reports/my-reports/'),

  motherReport: (id) =>
    api.get(`/reports/my-reports/${id}/`),

  // Consultation bookings
  bookings: () =>
    api.get('/reports/bookings/'),

  createBooking: (data) =>
    api.post('/reports/bookings/', data),

  // Pay for a consultation booking
  payBooking: (id, data) =>
    api.post(`/reports/bookings/${id}/pay/`, data),

  // Admin payment records
  adminPayments: () =>
    api.get('/reports/admin/payments/'),
}

// ==========================================
// CONSULTATION FEES
// ==========================================

// These are frontend fallback values.
// The backend should remain the source of truth
// for actual consultation fees.

export const consultationFees = {
  followup: 500,
  standard: 1000,
  specialist: 2500,
}

// ==========================================
// ADMIN
// ==========================================

export const adminAPI = {
  users: (params) =>
    api.get('/auth/admin/users/', { params }),

  auditLogs: (params) =>
    api.get('/auth/admin/audit-logs/', { params }),

  payments: () =>
    api.get('/reports/admin/payments/'),
}

// ==========================================
// CHATBOT
// ==========================================

export const chatbotAPI = {
  send: (message) =>
    api.post('/core/chatbot/', { message }),
}

// ==========================================
// DEFAULT API EXPORT
// ==========================================

export default api
