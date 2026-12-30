import React, { useEffect, useState } from 'react';
import { adminService, BACKEND_URL } from '../services/api';
import {
  ShieldCheck, CheckCircle, XCircle, Search, UserPlus,
  Users, Briefcase, Power, RefreshCw, X, Link2, Copy, Check,
  Clock, FileText, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../styles/UserManagement.css';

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

const ensureUserPanelOfficialInviteLink = (rawLink?: string, identifier?: string, fallbackRefId?: string): string => {
  const userPanelOrigin = resolveUserPanelOrigin();
  const cleanId = identifier ? identifier.trim() : '';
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
  const params = new URLSearchParams();
  if (fallbackRefId) params.set('ref', fallbackRefId);
  if (cleanId) {
    if (cleanId.includes('@')) params.set('email', cleanId);
    else params.set('phone', cleanId);
  }
  const qs = params.toString();
  return `${userPanelOrigin}/official-apply${qs ? `?${qs}` : ''}`;
};

const resolveDocUrl = (url?: string | null) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BACKEND_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const OfficialUsers: React.FC = () => {
  const [officials, setOfficials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'rejected' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  // Modal state: Direct Add vs Share User Panel Link
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'direct' | 'link'>('direct');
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

  // Share Invite Link State
  const [inviteIdentifier, setInviteIdentifier] = useState('');
  const [generatingLink, setGeneratingLink] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Action / Docs Modal State
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showDocModal, setShowDocModal] = useState<any>(null);

  const fetchOfficials = async () => {
    try {
      setLoading(true);
      const res = await adminService.getOfficials({
        status: 'all',
        search: search.trim() || undefined,
      });
      setOfficials(res.data?.data || []);
    } catch {
      toast.error('Failed to load Official Users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOfficials();
  }, []);

  const copyToClipboard = async (text: string) => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text).catch(() => {});
    }
  };

  const handleGenerateInviteLink = async (customIdentifier?: string) => {
    setGeneratingLink(true);
    try {
      const cleanId = (customIdentifier ?? inviteIdentifier).trim();
      const res = await adminService.generateOfficialInviteLink({
        identifier: cleanId || undefined,
      });
      const currentAdmin = JSON.parse(localStorage.getItem('admin_user') || '{}');
      const link = ensureUserPanelOfficialInviteLink(
        res.data?.data?.inviteLink,
        cleanId,
        res.data?.data?.refId || currentAdmin?.id
      );
      await copyToClipboard(link);
      setGeneratedLink(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      toast.success('User Panel invite link generated & copied to clipboard!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to generate Official User invite link');
    } finally {
      setGeneratingLink(false);
    }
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
      toast.success('Official User added directly & active! They can log in on User Panel (users.qobo1live.in).');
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

  const totalCount = officials.length;
  const pendingCount = officials.filter((o) => o.status === 'pending').length;
  const activeCount = officials.filter((o) => o.status === 'active').length;
  const totalSuperAdmins = officials.reduce((sum, o) => sum + (Number(o.superAdminCount) || 0), 0);
  const totalBadys = officials.reduce((sum, o) => sum + (Number(o.badyCount) || 0), 0);

  const openModalOnTab = (tab: 'direct' | 'link') => {
    setAddModalTab(tab);
    setShowAddModal(true);
    if (tab === 'link' && !generatedLink) {
      handleGenerateInviteLink('');
    }
  };

  return (
    <div className="user-management fade-in">
      <div className="header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={28} color="#6366f1" />
            Official Users
          </h2>
          <p className="subtitle">
            Top-level User Panel leaders: <strong>Official User → Super Admin → Bady → Agency → Host</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchOfficials}
            style={{
              padding: '11px 16px',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#334155',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => openModalOnTab('link')}
            style={{
              padding: '11px 16px',
              borderRadius: '10px',
              border: '1px solid #c7d2fe',
              background: '#eef2ff',
              color: '#4338ca',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Link2 size={16} /> Share Invite Link
          </button>
          <button
            type="button"
            className="primary flex-center gap-2"
            onClick={() => openModalOnTab('direct')}
          >
            <UserPlus size={18} />
            <span>Add Official User</span>
          </button>
        </div>
      </div>

      {/* Quick User-Panel Invite Link Card */}
      <div
        style={{
          marginBottom: '20px',
          padding: '16px 20px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 100%)',
          border: '1px solid #c7d2fe',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#1e1b4b', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link2 size={17} color="#4f46e5" />
            Share Official User Registration Link (User Panel Only)
          </div>
          <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '3px' }}>
            Users joining via this link submit requests on <strong>{resolveUserPanelOrigin().replace(/^https?:\/\//, '')}</strong> and wait for your Approve / Reject action here. Direct Add skips approval.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Optional mobile or email..."
            value={inviteIdentifier}
            onChange={(e) => setInviteIdentifier(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '0.85rem',
              minWidth: '210px',
            }}
          />
          <button
            type="button"
            onClick={() => handleGenerateInviteLink(inviteIdentifier)}
            disabled={generatingLink}
            style={{
              padding: '9px 16px',
              borderRadius: '10px',
              border: 'none',
              background: '#4f46e5',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {copiedLink ? <Check size={15} /> : <Copy size={15} />}
            {generatingLink ? 'Generating...' : copiedLink ? 'Copied!' : 'Generate & Copy Link'}
          </button>
        </div>

        {generatedLink && (
          <div
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '10px',
              background: '#ffffff',
              border: '1px solid #c7d2fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <code style={{ fontSize: '0.8rem', color: '#312e81', wordBreak: 'break-all' }}>{generatedLink}</code>
            <button
              type="button"
              onClick={async () => {
                await copyToClipboard(generatedLink);
                toast.success('Link copied!');
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #c7d2fe',
                background: '#eef2ff',
                color: '#4338ca',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Copy size={13} /> Copy
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="stats-row mb-6">
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-blue">TOTAL OFFICIAL USERS</span>
            <span className="value">{totalCount}</span>
          </div>
          <div className="stat-icon"><ShieldCheck size={30} color="#6366f1" /></div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('pending')}>
          <div className="stat-info">
            <span className="label" style={{ color: '#d97706' }}>PENDING APPROVALS</span>
            <span className="value" style={{ color: pendingCount > 0 ? '#d97706' : undefined }}>{pendingCount}</span>
          </div>
          <div className="stat-icon"><Clock size={30} color="#f59e0b" /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-green">ACTIVE OFFICIALS</span>
            <span className="value">{activeCount}</span>
          </div>
          <div className="stat-icon"><CheckCircle size={30} color="#10b981" /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-blue">LINKED SUPER ADMINS</span>
            <span className="value">{totalSuperAdmins}</span>
          </div>
          <div className="stat-icon"><Users size={30} color="#0ea5e9" /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-gray">LINKED BADYS (BD)</span>
            <span className="value">{totalBadys}</span>
          </div>
          <div className="stat-icon"><Briefcase size={30} color="#8b5cf6" /></div>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px', background: '#ffffff', padding: '18px 20px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['all', 'pending', 'active', 'rejected', 'inactive'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              style={{
                padding: '8px 16px',
                borderRadius: '10px',
                border: statusFilter === tab ? 'none' : '1px solid #e2e8f0',
                background: statusFilter === tab ? (tab === 'pending' ? '#f59e0b' : '#6366f1') : '#f8fafc',
                color: statusFilter === tab ? '#ffffff' : '#475569',
                fontWeight: 700,
                fontSize: '0.85rem',
                textTransform: 'capitalize',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>{tab}</span>
              {tab === 'pending' && pendingCount > 0 && (
                <span
                  style={{
                    padding: '1px 7px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    background: statusFilter === 'pending' ? 'rgba(255,255,255,0.28)' : '#fef3c7',
                    color: statusFilter === 'pending' ? '#ffffff' : '#b45309',
                  }}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOfficials();
          }}
          className="search-bar compact"
          style={{ maxWidth: '340px', width: '100%' }}
        >
          <Search size={16} />
          <input
            placeholder="Search Official name, phone, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </div>

      {/* Table */}
      <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 15px -5px rgba(0,0,0,0.05)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Official User</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Phone / Email</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Country / Network</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Super Admins</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Badys</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Status</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                    Loading Official Users...
                  </td>
                </tr>
              ) : filteredOfficials.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    No Official Users found.
                  </td>
                </tr>
              ) : (
                filteredOfficials.map((o) => {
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
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: o.status === 'pending' ? '#fffbeb' : undefined,
                      }}
                    >
                      <td style={{ padding: '14px 18px', fontWeight: 700, color: '#0f172a' }}>
                        <div>{o.fullName}</div>
                        {o.magicId && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Magic ID: {o.magicId}</div>}
                        {o.experience && (
                          <div style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 500, marginTop: '2px' }}>
                            Exp: {o.experience}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px 18px', color: '#334155', fontSize: '0.88rem' }}>
                        <div style={{ fontWeight: 600 }}>{o.phone || '-'}</div>
                        {o.email && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{o.email}</div>}
                      </td>
                      <td style={{ padding: '14px 18px', color: '#475569', fontSize: '0.86rem' }}>
                        <div>{o.country || '-'}</div>
                        {(o.docFront || o.docBack) && (
                          <button
                            type="button"
                            onClick={() => setShowDocModal(o)}
                            style={{
                              marginTop: '4px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#4338ca',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <FileText size={12} /> View Docs
                          </button>
                        )}
                      </td>
                      <td style={{ padding: '14px 18px', fontWeight: 800, color: '#4338ca' }}>{o.superAdminCount ?? 0}</td>
                      <td style={{ padding: '14px 18px', fontWeight: 800, color: '#0f172a' }}>{o.badyCount ?? 0}</td>
                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            background: statusBg,
                            color: statusColor,
                          }}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {o.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleProcessOfficial(o, 'approved')}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: '#16a34a',
                                  color: '#ffffff',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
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
                                  borderRadius: '8px',
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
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
                                borderRadius: '8px',
                                border: '1px solid #bbf7d0',
                                background: '#f0fdf4',
                                color: '#15803d',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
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
                              style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: o.status === 'active' ? '#dc2626' : '#16a34a',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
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

      {/* Add / Share Link Official User Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowAddModal(false)}>
          <div style={{ background: '#ffffff', borderRadius: '18px', maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserPlus size={20} color="#6366f1" /> Official User Onboarding
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
            </div>

            {/* Modal Mode Switcher */}
            <div style={{ display: 'flex', gap: '10px', padding: '16px 24px 0' }}>
              <button
                type="button"
                onClick={() => setAddModalTab('direct')}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: addModalTab === 'direct' ? 'none' : '1px solid #e2e8f0',
                  background: addModalTab === 'direct' ? '#6366f1' : '#f8fafc',
                  color: addModalTab === 'direct' ? '#ffffff' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <ShieldCheck size={16} /> Direct Add (Auto-Active)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddModalTab('link');
                  if (!generatedLink) handleGenerateInviteLink(inviteIdentifier);
                }}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: addModalTab === 'link' ? 'none' : '1px solid #e2e8f0',
                  background: addModalTab === 'link' ? '#4f46e5' : '#f8fafc',
                  color: addModalTab === 'link' ? '#ffffff' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Link2 size={16} /> Share User Panel Link
              </button>
            </div>

            {addModalTab === 'direct' ? (
              <form onSubmit={handleCreateOfficial} style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '0.84rem', fontWeight: 600 }}>
                  Adding directly activates the Official User immediately (no approval required). They log in on <strong>users.qobo1live.in</strong>.
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>FULL NAME *</label>
                    <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Official user name" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>MOBILE NUMBER *</label>
                    <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>EMAIL</label>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>COUNTRY</label>
                    <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>MAGIC ID</label>
                    <input value={form.magicId} onChange={(e) => setForm({ ...form, magicId: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>EXPERIENCE</label>
                    <input value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>PASSWORD *</label>
                    <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>CONFIRM PASSWORD *</label>
                    <input type="password" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', background: '#f1f5f9', fontWeight: 700, cursor: 'pointer' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: '#6366f1', color: '#fff', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <ShieldCheck size={16} /> {submitting ? 'Creating...' : 'Create Active Official User'}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ padding: '12px 14px', borderRadius: '10px', background: '#eef2ff', border: '1px solid #c7d2fe', color: '#3730a3', fontSize: '0.84rem', fontWeight: 600 }}>
                  This link opens the registration form on the <strong>User Panel ({resolveUserPanelOrigin().replace(/^https?:\/\//, '')})</strong> — Admin Panel URL is never shared. Anyone applying via this link appears in <strong>Pending Approvals</strong> until you approve or reject.
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>
                    PRE-FILL MOBILE OR EMAIL (OPTIONAL)
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      value={inviteIdentifier}
                      onChange={(e) => setInviteIdentifier(e.target.value)}
                      placeholder="Leave blank for general share link"
                      style={{ flex: 1, padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                    />
                    <button
                      type="button"
                      onClick={() => handleGenerateInviteLink(inviteIdentifier)}
                      disabled={generatingLink}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#4f46e5',
                        color: '#ffffff',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <Link2 size={15} /> {generatingLink ? 'Generating...' : 'Generate'}
                    </button>
                  </div>
                </div>

                {generatedLink ? (
                  <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', marginBottom: '6px' }}>GENERATED USER PANEL LINK</div>
                    <div style={{ fontSize: '0.82rem', color: '#1e1b4b', fontWeight: 600, wordBreak: 'break-all', marginBottom: '10px' }}>
                      {generatedLink}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(generatedLink);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2500);
                        toast.success('Official User invite link copied!');
                      }}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#16a34a',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                      {copiedLink ? 'Copied to Clipboard' : 'Copy Invite Link'}
                    </button>
                  </div>
                ) : (
                  <div style={{ padding: '12px', borderRadius: '10px', background: '#fff7ed', color: '#9a3412', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertCircle size={16} /> Click Generate to create a shareable User Panel link.
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', background: '#f1f5f9', fontWeight: 700, cursor: 'pointer' }}>
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {showDocModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowDocModal(null)}>
          <div style={{ background: '#ffffff', borderRadius: '18px', maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '22px 24px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Documents — {showDocModal.fullName}
              </h3>
              <button type="button" onClick={() => setShowDocModal(null)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              {showDocModal.docFront && (
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>DOCUMENT FRONT</div>
                  <img src={resolveDocUrl(showDocModal.docFront)} alt="Document Front" style={{ width: '100%', borderRadius: '10px', border: '1px solid #e2e8f0' }} />
                </div>
              )}
              {showDocModal.docBack && (
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>DOCUMENT BACK</div>
                  <img src={resolveDocUrl(showDocModal.docBack)} alt="Document Back" style={{ width: '100%', borderRadius: '10px', border: '1px solid #e2e8f0' }} />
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
