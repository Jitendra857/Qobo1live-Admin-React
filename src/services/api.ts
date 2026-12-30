import axios from 'axios';

// Dynamically resolve backend url: fallback to live URL when running in browser on Render/production, or use localhost in development.
const isLocalhost = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || 
   window.location.hostname === '127.0.0.1' || 
   window.location.hostname.startsWith('192.168.'));

let envUrl = String(import.meta.env.VITE_BACKEND_URL || '').trim();
if (typeof window !== 'undefined' && window.location.hostname === 'admin.qobo1live.in') {
  envUrl = 'https://api.qobo1live.in';
} else if (!envUrl || envUrl.includes('staging-api') || envUrl.includes('https:https:')) {
  envUrl = 'https://dev-api.qobo1live.in';
}
if (typeof window !== 'undefined' && window.location.protocol === 'https:' && envUrl.startsWith('http://')) {
  envUrl = envUrl.replace('http://', 'https://');
}
export const BACKEND_URL = envUrl;

const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 60000,
});

// Using dynamic token management for production readiness
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatic redirect on expired/invalid token
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      if (window.location.pathname !== '/' && !window.location.pathname.includes('/apply-super-admin')) {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export const adminService = {
  getStats: (country?: string) => api.get(`/admin/stats${country ? `?country=${country}` : ''}`),
  getLeaderboard: (type: 'GIFTER' | 'RECEIVER', period: 'DAILY' | 'WEEKLY' | 'ALL_TIME') => 
    api.get(`/admin/leaderboard?type=${type}&period=${period}`),
  login: (data: any) => api.post('/admin/login', data),
  sendOtp: (data: { phone: string }) => api.post('/admin/send-otp', data),
  verifyOtp: (data: { phone: string; otp: string }) => api.post('/admin/verify-otp', data),
  logout: () => api.post('/admin/logout'),
  getUsers: (search?: string) => api.get(`/admin/user-list${search ? `?search=${search}` : ''}`),
  getUserActivityHistory: (id: string) => api.get(`/admin/user/${id}/activity-history`),
  createUser: (data: any) => api.post('/admin/user-create', data),
  updateUser: (id: string, data: any) => api.put(`/admin/user/${id}`, data),
  deleteUser: (id: string) => api.delete(`/admin/user/${id}`),
  getLoginMulti: (data: any) => api.post('/admin/login-multi', data),
  getHosts: (superAdmin?: string, agency?: string, bady?: string, official?: string) => {
    const params = new URLSearchParams();
    if (superAdmin && superAdmin !== 'all') params.append('superAdmin', superAdmin);
    if (agency && agency !== 'all') params.append('agency', agency);
    if (bady && bady !== 'all') params.append('bady', bady);
    if (official && official !== 'all') params.append('official', official);
    const qs = params.toString();
    return api.get(`/admin/host-list${qs ? `?${qs}` : ''}`);
  },
  getPackages: () => api.get('/admin/package-list'),
  getGifts: () => api.get('/admin/gift-list'),
  getLuckyGifts: () => api.get('/admin/lucky-gifts'),
  getGiftStats: () => api.get('/admin/gift-stats'),
  manageGift: (action: string, data: any, id?: string) => 
    api.post(`/admin/gift-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  manageLuckyGift: (action: string, data: any, id?: string) => 
    api.post(`/admin/lucky-gift-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  managePackage: (action: string, data: any, id?: string) => 
    api.post(`/admin/package-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  getCategories: () => api.get('/admin/category-list'),
  manageCategory: (action: string, data: any, id?: string) => 
    api.post(`/admin/category-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  getAgencies: (superAdmin?: string, bady?: string, official?: string) => {
    const params = new URLSearchParams();
    if (superAdmin && superAdmin !== 'all') params.append('superAdmin', superAdmin);
    if (bady && bady !== 'all') params.append('bady', bady);
    if (official && official !== 'all') params.append('official', official);
    const qs = params.toString();
    return api.get(`/admin/agency-list${qs ? `?${qs}` : ''}`);
  },
  getWithdrawals: (params?: { status?: string; search?: string }) => api.get('/admin/withdrawals', { params }),
  getTransactions: (page?: number, limit?: number, type?: string, search?: string) => {
    const params = new URLSearchParams();
    if (page) params.append('page', String(page));
    if (limit) params.append('limit', String(limit));
    if (type && type !== 'all') params.append('type', type);
    if (search && search.trim()) params.append('search', search.trim());
    const qs = params.toString();
    return api.get(`/admin/transactions${qs ? `?${qs}` : ''}`);
  },
  processWithdrawal: (data: { id: string; status: string; adminNote?: string; reason?: string }) => 
    api.post('/admin/withdrawal-process', data),
  getAdmins: () => api.get('/admin/admins'),
  manageAdmin: (action: string, data: any, id?: string) => 
    api.post(`/admin/admin-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  inviteSuperAdmin: (data: { email?: string }) => api.post('/admin/invite-super-admin', data),
  createSuperAdminDirect: (data: any) => api.post('/admin/super-admin-create', data),
  getSuperAdminRequests: () => api.get('/admin/super-admin-requests'),
  processSuperAdminRequest: (data: { id: string; status: 'approved' | 'rejected' | 'email_dispatched'; feedback?: string }) => api.post('/admin/super-admin-process', data),
  deleteSuperAdminRequest: (id: string) => api.delete(`/admin/super-admin-request/${id}`),
  getTickets: () => api.get('/admin/tickets'),
  resolveTicket: (id: string) => api.put(`/admin/ticket/${id}/resolve`),
  getHelpTickets: () => api.get('/admin/help-tickets'),
  resolveHelpTicket: (id: string) => api.put(`/admin/help-ticket/${id}/resolve`),
  getAds: () => api.get('/admin/ads-config'),
  manageAd: (action: string, data: any, id?: string) => 
    api.post(`/admin/ad-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  getBanners: (type?: string, status?: string) => 
    api.get(`/admin/banners${type || status ? `?type=${type || 'all'}&status=${status || 'all'}` : ''}`),
  manageBanner: (action: string, data: any, id?: string) => 
    api.post(`/admin/banner-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  deleteBanner: (id: string) => api.delete(`/admin/banners/${id}`),
  getGames: () => api.get('/admin/games'),
  updateGame: (id: string, data: any) => api.put(`/admin/game/${id}`, data),
  getTasks: (category?: string) => api.get(`/admin/tasks${category ? `?category=${category}` : ''}`),
  manageTask: (action: string, data: any, id?: string) => 
    api.post(`/admin/task-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  // Simulation & Bots
  getBots: () => api.get('/admin/simulation/bots'),
  manageBot: (action: string, data: any, id?: string) => 
    api.post(`/admin/simulation/bot-action?action=${action}${id ? `&id=${id}` : ''}`, data),
  controlSimulation: (action: string, data: any, id?: string) => 
    api.post(`/admin/simulation/control?action=${action}${id ? `&id=${id}` : ''}`, data),

  // Ambience & Assets
  getBackgrounds: () => api.get('/admin/ambience/backgrounds'),
  manageAmbience: (action: string, data: any, id?: string) => 
    api.post(`/admin/ambience/action?action=${action}${id ? `&id=${id}` : ''}`, data),
  
  // Database Synchronization
  syncMasterDataToProd: (params?: { qaUrl?: string; prodUrl?: string }) => 
    api.get(`/sync-master-qa-to-prod`, { params }),

  // PK Battle Management
  getPKBattles: () => api.get('/admin/pk-battles'),

  forceLogoutUser: (id: string) => api.post(`/admin/user/${id}/logout`),
  getRooms: () => api.get('/admin/rooms'),
  deleteRoom: (id: string) => api.delete(`/admin/rooms/${id}`),
  endRoom: (id: string) => api.post(`/admin/rooms/${id}/end`),
  shutdownRoom: (id: string) => api.delete(`/admin/rooms/${id}`),
  logoutRoomHost: (id: string) => api.post(`/admin/rooms/${id}/logout-host`),
  getLiveStreams: () => api.get('/admin/live-streams'),
  endLiveStream: (id: string) => api.delete(`/admin/live-streams/${id}`),
  shutdownLiveStream: (id: string) => api.delete(`/admin/live-streams/${id}`),
  logoutLiveStreamHost: (id: string) => api.post(`/admin/live-streams/${id}/logout-host`),
  updateRoomConfig: (data: any) => api.put('/admin/rooms/config', data),
  getFrames: (type?: string) => api.get(`/frame/admin/list${type ? `?type=${type}` : ''}`),
  getEntryFrames: () => api.get('/frame/admin/list?type=entry'),
  manageFrame: (action: string, data: any) => api.post('/frame/admin/action', data),
  getBackgroundsList: () => api.get('/background/admin/list'),
  manageBackground: (action: string, data: any) => api.post('/background/admin/action', data),
  getEmojis: () => api.get(`/emojis/public-list?t=${Date.now()}`),
  getPublicEmojis: () => api.get(`/emojis/public-list?t=${Date.now()}`),
  manageEmoji: (action: string, data: any, id?: string) => 
    api.post(`/emoji/admin/action?action=${action}${id ? `&id=${id}` : ''}`, data),
  seedEmojis: () => api.post('/emoji/admin/seed'),

  // Notifications
  getNotifications: () => api.get('/admin/notifications'),
  sendBroadcast: (data: any) => api.post('/admin/notifications/send', data),

  // Settings
  getSettings: () => api.get('/admin/settings'),
  updateSetting: (data: any) => api.put('/admin/settings/update', data),

  assignCoins: (data: { user_id: string; amount: number; type?: 'coins' | 'diamonds'; action?: 'add' | 'remove' | 'set' }) => 
    api.post('/admin/assign-coins', data),

  // Partner Coins (Agency & Super Admin Allocation & History)
  getPartnerCoins: (type?: string, search?: string) => {
    const params = new URLSearchParams();
    if (type && type !== 'all') params.append('type', type);
    if (search && search.trim()) params.append('search', search.trim());
    const qs = params.toString();
    return api.get(`/admin/partner-coins/list${qs ? `?${qs}` : ''}`);
  },
  adjustPartnerCoins: (data: {
    userIds: string[];
    amount: number;
    action: 'add' | 'remove' | 'set';
    period?: 'weekly' | 'monthly' | 'yearly' | 'custom';
    reason?: string;
  }) => api.post('/admin/partner-coins/adjust', data),
  getPartnerCoinsHistory: (params?: { userId?: string; period?: string; type?: string; page?: number; limit?: number }) => {
    const sp = new URLSearchParams();
    if (params?.userId) sp.append('userId', params.userId);
    if (params?.period && params.period !== 'all') sp.append('period', params.period);
    if (params?.type && params.type !== 'all') sp.append('type', params.type);
    if (params?.page) sp.append('page', String(params.page));
    if (params?.limit) sp.append('limit', String(params.limit));
    const qs = sp.toString();
    return api.get(`/admin/partner-coins/history${qs ? `?${qs}` : ''}`);
  },
  
  approveHost: (data: { application_id: string; status: string; feedback?: string }) => 
    api.post('/admin/host-approve', data),
  inviteHost: (data: { email: string }) => api.post('/admin/invite-host', data),
  deleteHostRequest: (id: string) => api.delete(`/admin/host-application/${id}`),

  approveAgency: (data: { agency_id: string; status: string; feedback?: string }) => 
    api.post('/admin/agency-approve', data),
  inviteAgency: (data: { email: string }) => api.post('/admin/invite-agency', data),
  deleteAgencyRequest: (id: string) => api.delete(`/admin/agency/${id}`),
  
  // Seller Management
  listSellers: () => api.get('/admin/sellers'),
  createSeller: (data: any) => api.post('/admin/seller-create', data),
  updateSeller: (id: string, data: any) => api.put(`/admin/seller/${id}`, data),
  deleteSeller: (id: string) => api.delete(`/admin/seller/${id}`),
  manageSellerStock: (data: any) => api.post('/admin/seller-stock', data),
  getSellerReports: (id: string) => api.get(`/admin/seller-reports/${id}`),

  // Seller Portal (For the logged in seller)
  getSellerDashboard: () => api.get('/admin/seller-portal/dashboard'),
  sellCoinsToUser: (data: any) => api.post('/admin/seller-portal/sell', data),

  // Agency & Super Admin Extensions
  getSuperAdminDashboard: () => api.get('/super-admin/dashboard'),
  getAgencyDashboard: () => api.get('/agency/dashboard'),
  getAgencyHostList: () => api.get('/agency/host-list'),
  getAgencyHostApplications: (status?: string) => api.get(`/agency/host-applications${status ? `?status=${status}` : ''}`),
  approveAgencyHost: (id: string, data: any) => api.post(`/agency/host-applications/${id}/approve`, data),
  rejectAgencyHost: (id: string, data: any) => api.post(`/agency/host-applications/${id}/reject`, data),

  getAgencyRevenue: () => api.get('/agency/revenue'),
  getGlobalAgencyStats: () => api.get('/admin/agency-stats'),
  payoutAgency: (data: { agencyId: string }) => api.post('/admin/agency-payout', data),
  getAgencyLink: (agencyId: string) => api.get(`/admin/agency-link?agency_id=${agencyId}`),

  // PK & Dating
  getPKStatus: (battleId: string) => api.get(`/pk/status?battle_id=${battleId}`),

  // VIP Management
  getVipPackages: () => api.get('/admin/vip-list'),
  manageVipPackage: (action: string, data: any, id?: string) => 
    api.post(`/admin/vip-action?action=${action}${id ? `&id=${id}` : ''}`, data),

  // Moderation
  getModerationStats: () => api.get('/admin/moderation/stats'),
  getReports: () => api.get('/admin/moderation/reports'),
  resolveReport: (id: string) => api.post(`/admin/moderation/reports/${id}/resolve`),
  getBannedWords: () => api.get('/admin/moderation/words'),
  manageBannedWord: (data: { action: 'ADD' | 'REMOVE'; word?: string; id?: string }) => 
    api.post('/admin/moderation/word-action', data),

  // Payment Gateways
  getGateways: () => api.get('/admin/gateway-list'),
  manageGateway: (action: string, data: any, id?: string) => 
    api.post(`/admin/gateway-action?action=${action}${id ? `&id=${id}` : ''}`, data),

  // Tracking
  getAgencyTracking: (superAdmin?: string, bady?: string, official?: string) => {
    const params = new URLSearchParams();
    if (superAdmin && superAdmin !== 'all') params.append('superAdmin', superAdmin);
    if (bady && bady !== 'all') params.append('bady', bady);
    if (official && official !== 'all') params.append('official', official);
    const qs = params.toString();
    return api.get(`/admin/tracking/agencies${qs ? `?${qs}` : ''}`)
      .catch(() => api.get(`/admin/agency-tracking${qs ? `?${qs}` : ''}`));
  },
  getHostTracking: (superAdmin?: string, bady?: string, official?: string) => {
    const params = new URLSearchParams();
    if (superAdmin && superAdmin !== 'all') params.append('superAdmin', superAdmin);
    if (bady && bady !== 'all') params.append('bady', bady);
    if (official && official !== 'all') params.append('official', official);
    const qs = params.toString();
    return api.get(`/admin/tracking/hosts${qs ? `?${qs}` : ''}`)
      .catch(() => api.get(`/admin/host-tracking${qs ? `?${qs}` : ''}`));
  },
  getSuperAdmins: () => api.get('/admin/super-admins').catch(() => api.get('/admin/admins')),

  // Bady (BD) Management & Monitor / CS Portal Staff
  getBadys: (params?: { status?: string; search?: string; superAdmin?: string; official?: string }) =>
    api.get('/admin/badys', { params }),
  createBadyDirect: (data: FormData | Record<string, any>) =>
    api.post('/admin/badys', data, data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  processBady: (id: string, status: 'approved' | 'rejected' | 'active' | 'inactive') =>
    api.post(`/admin/badys/${id}/process`, { status }),
  getPortalStaff: (params?: { role?: string; search?: string }) =>
    api.get('/admin/portal-staff', { params }),
  createPortalStaff: (data: any) =>
    api.post('/admin/portal-staff', data),
  togglePortalStaffStatus: (id: string, status: 'active' | 'inactive') =>
    api.patch(`/admin/portal-staff/${id}/status`, { status }),

  // Official Users & Portal Super Admins (User Panel Hierarchy)
  getOfficials: (params?: { status?: string; search?: string }) =>
    api.get('/admin/officials', { params }),
  createOfficial: (data: any) =>
    api.post('/admin/officials', data),
  generateOfficialInviteLink: (data?: { identifier?: string }) =>
    api.post('/admin/officials/invite-link', data || {}),
  processOfficial: (id: string, status: 'approved' | 'rejected' | 'active' | 'inactive') =>
    api.post(`/admin/officials/${id}/process`, { status }),
  toggleOfficialStatus: (id: string, status: 'active' | 'inactive') =>
    api.patch(`/admin/officials/${id}/status`, { status }),
  getPortalSuperAdmins: (params?: { status?: string; search?: string; officialId?: string }) =>
    api.get('/admin/portal-super-admins', { params }),
  createPortalSuperAdmin: (data: any) =>
    api.post('/admin/portal-super-admins', data),
  processPortalSuperAdmin: (id: string, status: 'approved' | 'rejected' | 'active' | 'inactive') =>
    api.post(`/admin/portal-super-admins/${id}/process`, { status }),
  clearEconomyData: () => api.get('/clean-economy-test'),
  clearUserEconomyData: (id: string) => api.get(`/clean-user-economy/${id}`),

  // Locations Manager Endpoints
  getCountries: () => api.get('/auth/countries'),
  getStates: (countryId: string) => api.get(`/auth/states?countryId=${countryId}`),
  createCountry: (data: { name: string; code: string }) => api.post('/auth/countries', data),
  createState: (data: { name: string; countryId: string }) => api.post('/auth/states', data),
  // Room Backgrounds CRUD
  getRoomBackgrounds: () => api.get('/admin/room-backgrounds'),
  createRoomBackground: (data: FormData) => api.post('/admin/room-backgrounds', data),
  updateRoomBackground: (id: string, data: FormData) => api.put(`/admin/room-backgrounds/${id}`, data),
  deleteRoomBackground: (id: string) => api.delete(`/admin/room-backgrounds/${id}`),
};

export default api;
