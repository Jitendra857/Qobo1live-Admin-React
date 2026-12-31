import React, { useEffect, useState } from 'react';
import { adminService, BACKEND_URL } from '../services/api';
import {
  Search, Plus, Users, UserCheck, UserX, Clock,
  Power, X, Link2, Copy, Check, Share2,
  FileText, CheckCircle, XCircle, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../styles/OfficialUsers.css';

const resolveUserPanelOrigin = (): string => {
  const envUrl = String(import.meta.env.VITE_USER_PANEL_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host.startsWith('qa-')) return 'https://qa-users.qobo1live.in';
    if (host === 'localhost' || host === '127.0.0.1') return 'http://localhost:5174';
  }
  return 'https://users.qobo1live.in';
};

const ensureUserPanelOfficialInviteLink = (rawLink?: string, fallbackRefId?: string): string => {
  const userPanelOrigin = resolveUserPanelOrigin();
  if (rawLink) {
    try {
      const parsed = new URL(rawLink);
      // Security guarantee: always rewrite to User Panel origin (never expose Admin Panel domain)
      if (!parsed.origin.includes('users.qobo1live.in') && !parsed.origin.includes('localhost:5174')) {
        return `${userPanelOrigin}${parsed.pathname}${parsed.search}`;
      }
      return rawLink;
    } catch {
      // Fallback below
    }
  }
  const ref = (fallbackRefId || '').trim();
  return ref
    ? `${userPanelOrigin}/official-apply?ref=${encodeURIComponent(ref)}`
    : `${userPanelOrigin}/official-apply`;
};

const resolveDocUrl = (url?: string | null) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BACKEND_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const OfficialUsers: React.FC = () => {
  const currentAdmin = JSON.parse(localStorage.getItem('admin_user') || '{}');

  const [officials, setOfficials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'rejected' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  // Share link state (immediately pre-populated on User Panel domain)
  const [shareLink, setShareLink] = useState<string>(() =>
    ensureUserPanelOfficialInviteLink(undefined, currentAdmin?.id)
  );
  const [copied, setCopied] = useState(false);

  // Add Official User modal state (Direct Add -> Auto-Active)
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    country: 'India',
    magicId: '',
    experience: '',
    password: '',
    confirmPassword: '',
  });

  // Action / Docs modal state
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showDocModal, setShowDocModal] = useState<any>(null);

  const fetchOfficials = async (query = search) => {
    try {
      setLoading(true);
      const res = await adminService.getOfficials({
        status: 'all',
        search: query.trim() || undefined,
      });
      setOfficials(res.data?.data || []);
    } catch {
      toast.error('Failed to load Official Users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOfficials('');
    adminService
      .generateOfficialInviteLink({})
      .then((res) => {
        const verifiedLink = ensureUserPanelOfficialInviteLink(
          res.data?.data?.inviteLink,
          res.data?.data?.refId || currentAdmin?.id
        );
        setShareLink(verifiedLink);
      })
      .catch(() => {
        // Keep safe local fallback link with admin UUID
      });
  }, []);

  const copyShareLink = async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareLink).catch(() => {});
    }
    setCopied(true);
    toast.success('Official User registration link copied!');
    setTimeout(() => setCopied(false), 2200);
  };

  const shareOnWhatsApp = () => {
    const msg = encodeURIComponent(
      `Join Qobo1live as an Official User! Fill this registration form on our User Panel: ${shareLink}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const handleCreateOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim() || !form.password) {
      toast.error('Full Name, Mobile Number, and Password are required.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Password and Confirm Password do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await adminService.createOfficial({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        country: form.country.trim() || 'India',
        magicId: form.magicId.trim() || undefined,
        experience: form.experience.trim() || undefined,
        password: form.password,
      });
      toast.success('Official User added & activated immediately!');
      setShowAddModal(false);
      setForm({
        fullName: '',
        phone: '',
        email: '',
        country: 'India',
        magicId: '',
        experience: '',
        password: '',
        confirmPassword: '',
      });
      fetchOfficials();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create Official User');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessOfficial = async (official: any, nextStatus: 'approved' | 'rejected') => {
    setProcessingId(official.id);
    try {
      await adminService.processOfficial(official.id, nextStatus);
      toast.success(
        nextStatus === 'approved'
          ? `${official.fullName} approved & activated!`
          : `${official.fullName} request rejected.`
      );
      fetchOfficials();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to process Official User');
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleStatus = async (official: any) => {
    const nextStatus = official.status === 'active' ? 'inactive' : 'active';
    setProcessingId(official.id);
    try {
      await adminService.toggleOfficialStatus(official.id, nextStatus);
      toast.success(`Official User marked as ${nextStatus}`);
      fetchOfficials();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setProcessingId(null);
    }
  };

  const totalCount = officials.length;
  const activeCount = officials.filter((o) => o.status === 'active').length;
  const pendingCount = officials.filter((o) => o.status === 'pending').length;
  const rejectedCount = officials.filter((o) => o.status === 'rejected').length;
  const inactiveCount = officials.filter((o) => o.status === 'inactive').length;

  const filteredOfficials = officials.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (o.fullName || '').toLowerCase().includes(q) ||
      (o.phone || '').toLowerCase().includes(q) ||
      (o.email || '').toLowerCase().includes(q) ||
      (o.magicId || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="official-page fade-in">
      {/* Header matching User Panel Bady Management view */}
      <div className="official-page-header">
        <div>
          <h1 className="official-page-title">Official Users Management</h1>
          <p className="official-page-subtitle">
            Approve share-link applications or manually add Official Users (Official User → Super Admin → Bady → Agency → Host)
          </p>
        </div>

        <button
          type="button"
          className="official-btn-primary"
          onClick={() => setShowAddModal(true)}
        >
          <Plus size={16} /> Add Official Manually
        </button>
      </div>

      {/* Sleek Invite Share Banner */}
      <div className="official-share-banner">
        <div className="official-share-left">
          <div className="official-share-icon">
            <Link2 size={20} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
              Shareable Official User Application Link
            </div>
            <div style={{ fontSize: 12.2, color: '#64748b' }}>
              Share this User Panel link with candidates — applications land in Pending Approval below. Manual additions activate immediately.
            </div>
            <div className="official-share-url-pill">{shareLink}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="official-btn-outline" onClick={copyShareLink}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          <button type="button" className="official-btn-whatsapp" onClick={shareOnWhatsApp}>
            <Share2 size={14} /> WhatsApp
          </button>
        </div>
      </div>

      {/* Interactive 4-Card KPI Strip */}
      <div className="official-kpi-strip">
        <div
          className={`official-kpi-card ${statusFilter === 'all' ? 'active-ring' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          <div>
            <div className="official-kpi-label">Total Officials</div>
            <div className="official-kpi-val">{totalCount}</div>
            <div className="official-kpi-sub">All invited &amp; added</div>
          </div>
          <div className="official-icon-pill" style={{ background: 'rgba(79, 70, 229, 0.12)', color: '#4f46e5' }}>
            <Users size={19} />
          </div>
        </div>

        <div
          className={`official-kpi-card ${statusFilter === 'active' ? 'active-ring' : ''}`}
          onClick={() => setStatusFilter('active')}
        >
          <div>
            <div className="official-kpi-label">Active Officials</div>
            <div className="official-kpi-val" style={{ color: '#16a34a' }}>{activeCount}</div>
            <div className="official-kpi-sub">Can add Super Admins</div>
          </div>
          <div className="official-icon-pill" style={{ background: '#dcfce7', color: '#15803d' }}>
            <UserCheck size={19} />
          </div>
        </div>

        <div
          className={`official-kpi-card ${statusFilter === 'pending' ? 'active-ring' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          <div>
            <div className="official-kpi-label">Pending Approval</div>
            <div className="official-kpi-val" style={{ color: '#d97706' }}>{pendingCount}</div>
            <div className="official-kpi-sub">Via share link</div>
          </div>
          <div className="official-icon-pill" style={{ background: '#fef3c7', color: '#b45309' }}>
            <Clock size={19} />
          </div>
        </div>

        <div
          className={`official-kpi-card ${statusFilter === 'rejected' ? 'active-ring' : ''}`}
          onClick={() => setStatusFilter('rejected')}
        >
          <div>
            <div className="official-kpi-label">Rejected</div>
            <div className="official-kpi-val" style={{ color: '#dc2626' }}>{rejectedCount}</div>
            <div className="official-kpi-sub">Declined requests</div>
          </div>
          <div className="official-icon-pill" style={{ background: '#fee2e2', color: '#b91c1c' }}>
            <UserX size={19} />
          </div>
        </div>
      </div>

      {/* Unified Data Surface: Segmented Tabs + Search + Table */}
      <div className="official-data-surface">
        <div className="official-data-toolbar">
          <div className="official-segmented-tabs">
            {(
              [
                { key: 'all', label: 'All', count: totalCount },
                { key: 'pending', label: 'Pending', count: pendingCount },
                { key: 'active', label: 'Approved', count: activeCount },
                { key: 'rejected', label: 'Rejected', count: rejectedCount },
                ...(inactiveCount > 0 ? [{ key: 'inactive' as const, label: 'Disabled', count: inactiveCount }] : []),
              ] as Array<{ key: 'all' | 'pending' | 'active' | 'rejected' | 'inactive'; label: string; count: number }>
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                className={`official-segmented-tab ${statusFilter === t.key ? 'active' : ''}`}
                onClick={() => setStatusFilter(t.key)}
              >
                {t.label}
                <span className="official-tab-count">{t.count}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchOfficials(search);
            }}
            style={{ display: 'flex', gap: 8, flex: '1 1 280px', maxWidth: 420 }}
          >
            <div className="official-search-wrap">
              <Search size={15} className="official-search-icon" />
              <input
                className="official-search-input"
                placeholder="Search name, phone, Magic ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="official-btn-primary official-btn-sm">
              Search
            </button>
          </form>
        </div>

        <div className="official-table-scroll">
          <table className="official-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Official Name</th>
                <th>Phone</th>
                <th>Country</th>
                <th>Super Admins</th>
                <th>Badys</th>
                <th>Docs</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ padding: '44px 16px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                    Loading Official Users...
                  </td>
                </tr>
              ) : filteredOfficials.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '48px 16px', textAlign: 'center', color: '#64748b' }}>
                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <div className="official-icon-pill" style={{ background: 'rgba(79,70,229,0.1)', color: '#4f46e5' }}>
                        <Users size={20} />
                      </div>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>No Official Users found</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredOfficials.map((o, idx) => {
                  const statusBg =
                    o.status === 'active'
                      ? '#dcfce7'
                      : o.status === 'pending'
                        ? '#fef3c7'
                        : '#fee2e2';
                  const statusColor =
                    o.status === 'active'
                      ? '#15803d'
                      : o.status === 'pending'
                        ? '#b45309'
                        : '#b91c1c';
                  const isBusy = processingId === o.id;

                  return (
                    <tr
                      key={o.id}
                      style={{ background: o.status === 'pending' ? '#fffbeb' : undefined }}
                    >
                      <td style={{ color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{o.fullName}</div>
                        {o.magicId && <div style={{ fontSize: 11.5, color: '#64748b' }}>Magic ID: {o.magicId}</div>}
                        {o.experience && (
                          <div style={{ fontSize: 11.5, color: '#475569' }}>Exp: {o.experience}</div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{o.phone || '-'}</div>
                        {o.email && <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.email}</div>}
                      </td>
                      <td style={{ color: '#475569' }}>{o.country || '-'}</td>
                      <td style={{ fontWeight: 800, color: '#4338ca' }}>{o.superAdminCount ?? 0}</td>
                      <td style={{ fontWeight: 800, color: '#0f172a' }}>{o.badyCount ?? 0}</td>
                      <td>
                        {o.docFront || o.docBack ? (
                          <button
                            type="button"
                            onClick={() => setShowDocModal(o)}
                            className="official-btn-outline"
                            style={{ padding: '4px 10px', fontSize: 11.5 }}
                          >
                            <FileText size={12} /> View Docs
                          </button>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: 11,
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            background: statusBg,
                            color: statusColor,
                          }}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {o.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleProcessOfficial(o, 'approved')}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: 8,
                                  border: 'none',
                                  background: '#16a34a',
                                  color: '#ffffff',
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <CheckCircle size={13} /> Approve
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleProcessOfficial(o, 'rejected')}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: 8,
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <XCircle size={13} /> Reject
                              </button>
                            </>
                          )}

                          {o.status === 'rejected' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleProcessOfficial(o, 'approved')}
                              style={{
                                padding: '6px 12px',
                                borderRadius: 8,
                                border: '1px solid #bbf7d0',
                                background: '#f0fdf4',
                                color: '#15803d',
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <CheckCircle size={13} /> Approve
                            </button>
                          )}

                          {(o.status === 'active' || o.status === 'inactive') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(o)}
                              className="official-btn-outline"
                              style={{
                                padding: '5px 11px',
                                fontSize: 12,
                                color: o.status === 'active' ? '#dc2626' : '#16a34a',
                              }}
                            >
                              {o.status === 'active' ? <XCircle size={13} /> : <Power size={13} />}
                              {o.status === 'active' ? 'Disable' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Official Manually Modal (Auto-Active) */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
          onClick={() => setShowAddModal(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 18,
              maxWidth: 560,
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={20} color="#5b4df7" /> Add Official Manually (Auto-Active)
                </h3>
                <div style={{ fontSize: 12.2, color: '#64748b', marginTop: 2 }}>
                  Manual additions become active immediately on User Panel (no approval needed).
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ background: '#f1f5f9', border: 'none', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOfficial} style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>FULL NAME *</label>
                  <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Official user name" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>MOBILE NUMBER *</label>
                  <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>EMAIL</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>COUNTRY</label>
                  <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>MAGIC ID</label>
                  <input value={form.magicId} onChange={(e) => setForm({ ...form, magicId: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>EXPERIENCE</label>
                  <input value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>PASSWORD *</label>
                  <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 5 }}>CONFIRM PASSWORD *</label>
                  <input type="password" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="official-btn-outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="official-btn-primary">
                  <ShieldCheck size={16} /> {submitting ? 'Creating...' : 'Create Active Official User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {showDocModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
          onClick={() => setShowDocModal(null)}
        >
          <div
            style={{ background: '#ffffff', borderRadius: 18, maxWidth: 640, width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '22px 24px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Documents — {showDocModal.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setShowDocModal(null)}
                style={{ background: '#f1f5f9', border: 'none', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              {showDocModal.docFront && (
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 6 }}>DOCUMENT FRONT</div>
                  <img src={resolveDocUrl(showDocModal.docFront)} alt="Document Front" style={{ width: '100%', borderRadius: 10, border: '1px solid #e2e8f0' }} />
                </div>
              )}
              {showDocModal.docBack && (
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', marginBottom: 6 }}>DOCUMENT BACK</div>
                  <img src={resolveDocUrl(showDocModal.docBack)} alt="Document Back" style={{ width: '100%', borderRadius: 10, border: '1px solid #e2e8f0' }} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfficialUsers;
