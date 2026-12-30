import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import toast from 'react-hot-toast';
import {
  Users, ShieldCheck, CheckCircle, XCircle, AlertCircle,
  TrendingUp, DollarSign, Wallet, Search, RefreshCw,
  Building2, UserCheck, Clock, ChevronDown, Edit3, Link2, Trash2, Mail, Send,
  LayoutGrid, List, Copy, Check
} from 'lucide-react';
import '../styles/UserManagement.css';
import { SearchableSelect } from '../components/SearchableSelect';

const AgencyHub: React.FC = () => {
  const [agencies, setAgencies] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [revenue, setRevenue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Official Users, Super Admins & Badys state
  const [officials, setOfficials] = useState<any[]>([]);
  const [selectedOfficial, setSelectedOfficial] = useState<string>('all');
  const [superAdmins, setSuperAdmins] = useState<any[]>([]);
  const [selectedSuperAdmin, setSelectedSuperAdmin] = useState<string>('all');
  const [badys, setBadys] = useState<any[]>([]);
  const [selectedBady, setSelectedBady] = useState<string>('all');

  // Reject / Modal State
  const [selectedAgency, setSelectedAgency] = useState<any>(null);
  const [feedback, setFeedback] = useState('');
  const [processing, setProcessing] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  const currentUser = JSON.parse(localStorage.getItem('admin_user') || '{}');
  const canApprove = currentUser?.role === 'super_admin';

  const fetchData = async (adminFilter = selectedSuperAdmin, badyFilter = selectedBady, officialFilter = selectedOfficial) => {
    try {
      setLoading(true);
      const [agenciesRes, revenueRes, adminsRes, portalSaRes, officialsRes, badysRes] = await Promise.allSettled([
        adminService.getAgencies(adminFilter, badyFilter, officialFilter),
        adminService.getGlobalAgencyStats(),
        adminService.getSuperAdmins(),
        adminService.getPortalSuperAdmins({ status: 'all' }),
        adminService.getOfficials({ status: 'all' }),
        adminService.getBadys({
          status: 'all',
          superAdmin: adminFilter !== 'all' ? adminFilter : undefined,
          official: officialFilter !== 'all' ? officialFilter : undefined
        })
      ]);
      const list = agenciesRes.status === 'fulfilled' && agenciesRes.value?.data?.data ? agenciesRes.value.data.data : [];
      setAgencies(list);
      setFiltered(list);
      if (revenueRes.status === 'fulfilled') {
        setRevenue(revenueRes.value?.data?.data || null);
      }

      const mergedSas: any[] = [];
      const seenSa = new Set<string>();
      if (portalSaRes.status === 'fulfilled') {
        (portalSaRes.value?.data?.data || []).forEach((p: any) => {
          const val = p.email || p.phone || p.id;
          seenSa.add(String(val).toLowerCase());
          mergedSas.push({ id: p.id, name: p.fullName, email: val });
        });
      }
      if (adminsRes.status === 'fulfilled') {
        const adminList = adminsRes.value?.data?.data || [];
        adminList.filter((a: any) => a.role === 'super_admin').forEach((a: any) => {
          const val = a.email || a.whatsapp || a.id;
          if (seenSa.has(String(val).toLowerCase())) return;
          mergedSas.push(a);
        });
      }
      setSuperAdmins(mergedSas);

      if (officialsRes.status === 'fulfilled') {
        setOfficials(officialsRes.value?.data?.data || []);
      }
      if (badysRes.status === 'fulfilled') {
        setBadys(badysRes.value?.data?.data || []);
      }
    } catch (err) {
      toast.error('Failed to load agency data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchData(selectedSuperAdmin, selectedBady, selectedOfficial); 
  }, [selectedSuperAdmin, selectedBady, selectedOfficial]);

  // Live search + status filter
  useEffect(() => {
    let result = agencies;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(a =>
        a.name?.toLowerCase().includes(q) ||
        a.code?.toLowerCase().includes(q) ||
        a.badyName?.toLowerCase().includes(q) ||
        a.owner?.name?.toLowerCase().includes(q) ||
        a.owner?.phone?.includes(q) ||
        a.owner?.email?.toLowerCase().includes(q) ||
        a.invitedBy?.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      result = result.filter(a => {
        const norm = (a.status === 'approved' || a.status === 'active') ? 'active' : a.status;
        return norm === statusFilter;
      });
    }
    if (selectedBady !== 'all') {
      result = result.filter(a => a.badyId === selectedBady || a.invitedBy === selectedBady);
    }
    setFiltered(result);
  }, [search, statusFilter, selectedBady, agencies]);

  const handleApprove = async (agencyId: string, status: 'active' | 'rejected', fb?: string) => {
    try {
      setProcessing(true);
      const res = await adminService.approveAgency({ agency_id: agencyId, status, feedback: fb });
      if (res.data.statusCode === 1) {
        toast.success(`Agency ${status === 'active' ? '✅ Approved' : '❌ Rejected'}`);
        setShowRejectModal(false);
        setFeedback('');
        setSelectedAgency(null);
        fetchData();
      } else {
        toast.error(res.data.message || 'Action failed');
      }
    } catch {
      toast.error('Error processing agency action');
    } finally {
      setProcessing(false);
    }
  };

  const openRejectModal = (agency: any) => {
    setSelectedAgency(agency);
    setFeedback('');
    setShowRejectModal(true);
  };

  const handleDeleteAgency = async (id: string) => {
    if (!window.confirm("Are you sure you want to completely remove this agency record?")) return;
    try {
      await adminService.deleteAgencyRequest(id);
      toast.success('Agency record removed successfully.');
      fetchData();
    } catch (err: any) {
      toast.error('Failed to remove agency.');
    }
  };

  const handlePayout = async () => {
    setPayoutLoading(true);
    try {
      await adminService.payoutAgency({ agencyId: 'all' });
      toast.success('All pending commissions processed successfully');
      fetchData();
    } catch {
      toast.error('No pending commissions or payout failed');
    } finally {
      setPayoutLoading(false);
    }
  };

  const pendingCount  = agencies.filter(a => a.status === 'pending').length;
  const approvedCount = agencies.filter(a => a.status === 'active' || a.status === 'approved').length;

  return (
    <div className="user-management fade-in">
      <style>{`
        .agency-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 28px;
        }
        .agency-stat-card {
          background: var(--bg-surface) !important;
          border: 1px solid var(--glass-border) !important;
          border-radius: 20px;
          padding: 24px 20px;
          display: flex;
          align-items: center;
          gap: 16px;
          box-shadow: var(--card-shadow) !important;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .agency-stat-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
        }
        .agency-stat-card.blue::before  { background: linear-gradient(90deg, #3b82f6, #60a5fa); }
        .agency-stat-card.green::before { background: linear-gradient(90deg, #10b981, #34d399); }
        .agency-stat-card.amber::before { background: linear-gradient(90deg, #f59e0b, #fbbf24); }
        .agency-stat-card.purple::before{ background: linear-gradient(90deg, #8b5cf6, #a78bfa); }
        .agency-stat-card.rose::before  { background: linear-gradient(90deg, #f43f5e, #fb7185); }
        .agency-stat-card:hover {
          transform: translateY(-4px);
          border-color: var(--accent-primary) !important;
          box-shadow: var(--card-shadow-hover) !important;
        }
        .stat-icon-box {
          width: 48px; height: 48px;
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .stat-icon-box.blue   { background: rgba(59,130,246,0.1);  color: #3b82f6; }
        .stat-icon-box.green  { background: rgba(16,185,129,0.1);  color: #10b981; }
        .stat-icon-box.amber  { background: rgba(245,158,11,0.1);  color: #f59e0b; }
        .stat-icon-box.purple { background: rgba(139,92,246,0.1);  color: #8b5cf6; }
        .stat-icon-box.rose   { background: rgba(244,63,94,0.1);   color: #f43f5e; }
        .stat-num  { font-size: 1.8rem; font-weight: 900; color: var(--text-primary)!important; line-height:1; letter-spacing:-0.03em; }
        .stat-lbl  { font-size: 0.7rem; font-weight: 800; color: var(--text-secondary)!important; text-transform:uppercase; letter-spacing:0.08em; margin-top: 4px; }

        .agency-toolbar {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .agency-search {
          flex: 1;
          min-width: 220px;
          display: flex;
          align-items: center;
          gap: 10px;
          background: var(--input-bg)!important;
          border: 1px solid var(--glass-border)!important;
          border-radius: 12px;
          padding: 0 16px;
          height: 44px;
        }
        .agency-search input {
          background: transparent; border: none; outline: none;
          color: var(--text-primary)!important;
          font-size: 0.88rem; font-weight: 600; width: 100%;
        }
        .agency-search input::placeholder { color: var(--text-secondary)!important; }
        .filter-select {
          background: var(--input-bg)!important;
          border: 1px solid var(--glass-border)!important;
          border-radius: 12px;
          padding: 10px 14px;
          color: var(--text-primary)!important;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          height: 44px;
          outline: none;
        }

        .premium-table { width:100%!important; border-collapse:separate!important; border-spacing:0 10px!important; }
        .premium-table th {
          padding: 14px 20px!important;
          font-size: 0.72rem!important; font-weight:800!important;
          text-transform:uppercase!important; letter-spacing:0.1em!important;
          color: var(--text-secondary)!important; border:none!important;
        }
        .premium-table td {
          padding: 16px 20px!important;
          background: var(--bg-surface)!important;
          border-top: 1px solid var(--glass-border)!important;
          border-bottom: 1px solid var(--glass-border)!important;
          color: var(--text-primary)!important;
          vertical-align: middle!important;
          height: 68px!important;
        }
        .premium-table td:first-child { border-left:1px solid var(--glass-border)!important; border-radius:14px 0 0 14px!important; }
        .premium-table td:last-child  { border-right:1px solid var(--glass-border)!important; border-radius:0 14px 14px 0!important; }
        .premium-table tbody tr { box-shadow: var(--card-shadow)!important; transition:all 0.25s!important; }
        .premium-table tbody tr:hover { transform:translateY(-2px)!important; box-shadow: var(--card-shadow-hover)!important; }
        .premium-table tbody tr:hover td { border-color: var(--accent-primary)!important; }

        .badge-code  { font-family:monospace; font-size:0.82rem; font-weight:800; color:#60a5fa!important; background:rgba(59,130,246,0.1)!important; padding:4px 10px; border-radius:8px; border:1px solid rgba(59,130,246,0.2)!important; }
        .badge-comm  { font-size:0.9rem; font-weight:800; color:#34d399!important; background:rgba(16,185,129,0.08)!important; padding:4px 10px; border-radius:8px; border:1px solid rgba(16,185,129,0.15)!important; }
        .badge-hosts { font-size:0.82rem; font-weight:800; color:#a78bfa!important; background:rgba(139,92,246,0.08)!important; padding:4px 10px; border-radius:8px; border:1px solid rgba(139,92,246,0.15)!important; display:flex; align-items:center; gap:4px; }
        .status-pill-ag { display:inline-flex; align-items:center; gap:5px; font-size:0.68rem; font-weight:800; padding:5px 10px; border-radius:8px; text-transform:uppercase; letter-spacing:0.05em; white-space:nowrap; }
        .status-pill-ag.pending  { background:rgba(245,158,11,0.1)!important;  color:#f59e0b!important; border:1px solid rgba(245,158,11,0.2)!important; }
        .status-pill-ag.active   { background:rgba(16,185,129,0.1)!important;  color:#10b981!important; border:1px solid rgba(16,185,129,0.2)!important; }
        .status-pill-ag.rejected { background:rgba(239,68,68,0.1)!important;   color:#ef4444!important; border:1px solid rgba(239,68,68,0.2)!important; }
      `}</style>

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="header-actions" style={{ marginBottom: '28px' }}>
        <div>
          <h1 className="page-title">Agency Hub</h1>
          <p style={{ color: 'var(--text-secondary)', fontWeight: 600, marginTop: '4px' }}>
            Manage recruitment networks, host approvals and commission payouts
          </p>
        </div>
        <div className="flex gap-3">
          <button
            className="secondary flex items-center gap-2"
            onClick={() => fetchData()}
            style={{ borderRadius: '12px', padding: '10px 18px', fontWeight: 700 }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          {canApprove && (
            <button
              className="primary flex items-center gap-2"
              onClick={handlePayout}
              disabled={payoutLoading}
              style={{ borderRadius: '12px', padding: '10px 20px', fontWeight: 800 }}
            >
              <Wallet size={16} />
              {payoutLoading ? 'Processing...' : 'Process Payouts'}
            </button>
          )}
        </div>
      </div>

      {/* ── Stats Grid ──────────────────────────────────────────────────────── */}
      <div className="agency-stats-grid">
        <div className="agency-stat-card blue">
          <div className="stat-icon-box blue"><Building2 size={22} /></div>
          <div><div className="stat-num">{agencies.length}</div><div className="stat-lbl">Total Agencies</div></div>
        </div>
        <div className="agency-stat-card amber">
          <div className="stat-icon-box amber"><Clock size={22} /></div>
          <div><div className="stat-num">{pendingCount}</div><div className="stat-lbl">Pending Review</div></div>
        </div>
        <div className="agency-stat-card green">
          <div className="stat-icon-box green"><CheckCircle size={22} /></div>
          <div><div className="stat-num">{approvedCount}</div><div className="stat-lbl">Active Agencies</div></div>
        </div>
        <div className="agency-stat-card green">
          <div className="stat-icon-box green"><DollarSign size={22} /></div>
          <div>
            <div className="stat-num">${approvedCount}</div>
            <div className="stat-lbl">Super Admin Earned ({(approvedCount * 10000).toLocaleString()} Coins)</div>
          </div>
        </div>
        <div className="agency-stat-card purple">
          <div className="stat-icon-box purple"><UserCheck size={22} /></div>
          <div>
            <div className="stat-num">{revenue?.approvedHosts ?? '—'}</div>
            <div className="stat-lbl">Approved Hosts</div>
          </div>
        </div>
        <div className="agency-stat-card rose">
          <div className="stat-icon-box rose"><DollarSign size={22} /></div>
          <div>
            <div className="stat-num">₹{((revenue?.pendingCommissions || 0) / 1000).toFixed(1)}k</div>
            <div className="stat-lbl">Pending Payouts</div>
          </div>
        </div>
      </div>

      {/* ── Filter Tabs ──────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        {[
          { id: 'all', label: 'All Agencies', count: agencies.length, color: '#3b82f6' },
          { id: 'active', label: 'Active', count: approvedCount, color: '#10b981' },
          { id: 'pending', label: 'Pending Review', count: pendingCount, color: '#f59e0b' },
          { id: 'rejected', label: 'Rejected', count: agencies.filter(a => a.status === 'rejected').length, color: '#ef4444' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 18px', borderRadius: '12px',
              border: statusFilter === tab.id ? `2px solid ${tab.color}` : '1px solid var(--glass-border)',
              background: statusFilter === tab.id ? `${tab.color}15` : 'var(--bg-surface)',
              color: statusFilter === tab.id ? tab.color : 'var(--text-secondary)',
              fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer',
              transition: 'all 0.2s ease', boxShadow: statusFilter === tab.id ? `0 4px 12px ${tab.color}25` : 'none'
            }}
          >
            <span>{tab.label}</span>
            <span style={{
              background: statusFilter === tab.id ? tab.color : 'rgba(148, 163, 184, 0.2)',
              color: statusFilter === tab.id ? '#ffffff' : 'var(--text-secondary)',
              padding: '2px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 900
            }}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div className="agency-toolbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
          <div className="agency-search" style={{ flex: 1 }}>
            <Search size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
            <input
              placeholder="Search by name, code, owner..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {officials.length > 0 && (
            <SearchableSelect
              value={selectedOfficial}
              onChange={(val) => {
                setSelectedOfficial(val);
                setSelectedSuperAdmin('all');
                setSelectedBady('all');
              }}
              placeholder="All Official Users"
              searchPlaceholder="Search official user..."
              prefixIcon={<ShieldCheck size={15} style={{ color: '#6366f1', flexShrink: 0 }} />}
              options={[
                { value: 'all', label: 'All Official Users' },
                ...officials.map(o => ({
                  value: o.id,
                  label: o.fullName ? `${o.fullName} (${o.phone || o.email || ''})` : o.id,
                  subLabel: o.email || o.phone
                }))
              ]}
              width="210px"
              height={44}
            />
          )}
          <SearchableSelect
            value={selectedSuperAdmin}
            onChange={(val) => {
              setSelectedSuperAdmin(val);
              setSelectedBady('all');
            }}
            placeholder="All Super Admins"
            searchPlaceholder="Search super admin..."
            prefixIcon={<ShieldCheck size={15} style={{ color: '#8b5cf6', flexShrink: 0 }} />}
            options={[
              { value: 'all', label: 'All Super Admins' },
              ...superAdmins.map(sa => ({
                value: sa.email,
                label: sa.name ? `${sa.name} (${sa.email})` : sa.email,
                subLabel: sa.email
              }))
            ]}
            width="230px"
            height={44}
          />
          <SearchableSelect
            value={selectedBady}
            onChange={setSelectedBady}
            placeholder="All Badys"
            searchPlaceholder="Search Bady..."
            prefixIcon={<Users size={15} style={{ color: '#0ea5e9', flexShrink: 0 }} />}
            options={[
              { value: 'all', label: 'All Badys' },
              ...badys.map(b => ({
                value: b.id,
                label: b.fullName ? `${b.fullName} (${b.phone || b.email || ''})` : b.id,
                subLabel: b.superAdminName ? `SA: ${b.superAdminName}` : undefined
              }))
            ]}
            width="220px"
            height={44}
          />
        </div>

        <div className="view-mode-toggle" style={{ margin: 0 }}>
          <button 
            type="button"
            className={`view-mode-btn ${viewMode === 'cards' ? 'active' : ''}`}
            onClick={() => setViewMode('cards')}
            title="Card Box Grid View"
          >
            <LayoutGrid size={15} />
            <span>Cards</span>
          </button>
          <button 
            type="button"
            className={`view-mode-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Table View"
          >
            <List size={15} />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* ── Agencies Listing (Cards / Table) ─────────────────────────────────── */}
      {loading ? (
        <div className="glass flex items-center justify-center" style={{ height: 280, borderRadius: 24, border: '1px solid var(--glass-border)' }}>
          <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Loading agencies...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass flex items-center justify-center" style={{ height: 280, borderRadius: 24, border: '1px solid var(--glass-border)', flexDirection: 'column', gap: 12 }}>
          <Users size={40} style={{ color: 'var(--text-secondary)', opacity: 0.4 }} />
          <p style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
            {search || statusFilter !== 'all' ? 'No agencies match your filter' : 'No agencies registered yet'}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', opacity: 0.7 }}>
            Agencies are registered from the mobile app and appear here for review.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        /* ── Card Box Grid View ─────────────────────────────────────────────── */
        <div className="agency-cards-grid">
          {filtered.map(agency => {
            const initial = (agency.name || (agency.owner ? agency.owner.name : 'Agency') || 'A').charAt(0).toUpperCase();
            return (
              <div key={agency.id} className="agency-card-box">
                {/* Header */}
                <div className="agency-card-header">
                  <div className="agency-card-title-wrap">
                    <div className="agency-card-avatar">
                      {initial}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="agency-card-name" title={agency.name || (agency.owner ? agency.owner.name : 'Agency')}>
                        {agency.name || (agency.owner ? agency.owner.name : 'Agency')}
                      </div>
                      <div className="agency-card-date">
                        Created: {new Date(agency.createdAt).toLocaleDateString()}
                        {agency.badyName && (
                          <span style={{ marginLeft: 8, padding: '1px 7px', borderRadius: 6, background: 'rgba(14,165,233,0.12)', color: '#0284c7', fontWeight: 700, fontSize: '0.7rem' }}>
                            Bady: {agency.badyName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className={`status-pill-ag ${agency.status}`}>
                    {agency.status === 'pending'  && <AlertCircle size={11} />}
                    {agency.status === 'active'   && <CheckCircle  size={11} />}
                    {agency.status === 'rejected' && <XCircle      size={11} />}
                    {agency.status?.toUpperCase()}
                  </span>
                </div>

                {/* Owner Block */}
                <div className="agency-card-owner">
                  <div className="agency-card-owner-title">Agency Owner</div>
                  {agency.owner ? (
                    <div className="agency-card-owner-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <span className="agency-card-owner-name">{agency.owner.name || 'Unnamed'}</span>
                        <span style={{ fontSize: '0.62rem', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, flexShrink: 0 }}>User</span>
                      </div>
                      <span className="agency-card-owner-contact" title={agency.owner.phone || agency.owner.email || ('ID: ' + agency.owner.id)}>
                        {agency.owner.phone || agency.owner.email || ('ID: ' + agency.owner.id)}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>System / Direct</span>
                  )}
                </div>

                {/* Meta Grid (Code, Commission, Hosts) */}
                <div className="agency-card-meta-grid">
                  <div className="agency-card-meta-item">
                    <span className="agency-card-meta-label">Agency Code</span>
                    <span 
                      className="agency-card-meta-val" 
                      style={{ 
                        fontFamily: 'monospace', 
                        fontSize: '0.85rem', 
                        color: '#3b82f6', 
                        cursor: 'pointer',
                        background: 'rgba(59,130,246,0.08)',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        width: 'fit-content'
                      }}
                      onClick={() => {
                        if (agency.code) {
                          navigator.clipboard.writeText(agency.code);
                          setCopiedCode(agency.code);
                          toast.success(`Agency code ${agency.code} copied!`);
                          setTimeout(() => setCopiedCode(null), 1800);
                        }
                      }}
                      title="Click to copy code"
                    >
                      {agency.code || '—'}
                      {copiedCode === agency.code ? <Check size={12} color="#10b981" /> : <Copy size={12} style={{ opacity: 0.6 }} />}
                    </span>
                  </div>

                  <div className="agency-card-meta-item">
                    <span className="agency-card-meta-label">Commission</span>
                    <span className="agency-card-meta-val" style={{ color: '#10b981', fontSize: '0.88rem' }}>
                      💰 {((agency.commissionRate || 0) * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="agency-card-meta-item" style={{ gridColumn: 'span 2' }}>
                    <span className="agency-card-meta-label">Active / Total Hosts</span>
                    <span className="agency-card-meta-val" style={{ color: '#8b5cf6', fontSize: '0.88rem' }}>
                      🎙️ {agency.approvedCount ?? 0} Approved / {agency.hostCount ?? 0} Total
                    </span>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="agency-card-actions">
                  {agency.status === 'pending' && canApprove ? (
                    <>
                      <button
                        className="op-btn edit"
                        onClick={() => handleApprove(agency.id, 'active')}
                        title="Approve Agency"
                        style={{ borderRadius: 10, background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)', height: 34, padding: '0 12px', width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800 }}
                      >
                        <CheckCircle size={15} /> Approve
                      </button>
                      <button
                        className="op-btn delete"
                        onClick={() => openRejectModal(agency)}
                        title="Reject Agency"
                        style={{ borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', height: 34, padding: '0 12px', width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800 }}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </>
                  ) : (
                    agency.status === 'active' ? (
                      <button
                        className="op-btn edit"
                        onClick={async () => {
                          try {
                            const res = await adminService.getAgencyLink(agency.id);
                            if (res.data.statusCode === 1) {
                              await navigator.clipboard.writeText(res.data.data.link);
                              toast.success('Recruitment link copied to clipboard!');
                            }
                          } catch (err) {
                            toast.error('Failed to get recruitment link');
                          }
                        }}
                        title="Copy Recruitment Link"
                        style={{ borderRadius: 10, background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.2)', height: 34, padding: '0 12px', width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800 }}
                      >
                        <Link2 size={15} /> Copy Invite Link
                      </button>
                    ) : (
                      <button
                        className="op-btn"
                        disabled
                        title="Already Processed"
                        style={{ borderRadius: 10, opacity: 0.4, cursor: 'not-allowed', height: 34, padding: '0 10px', width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', fontWeight: 700 }}
                      >
                        <ShieldCheck size={15} /> Processed
                      </button>
                    )
                  )}

                  {canApprove && (
                    <button
                      className="op-btn delete"
                      onClick={() => handleDeleteAgency(agency.id)}
                      title="Remove Agency"
                      style={{ borderRadius: 10, background: 'transparent', color: '#ef4444', border: '1px dashed #ef4444', height: 34, width: 34 }}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── Table View ─────────────────────────────────────────────────────── */
        <div className="glass" style={{ borderRadius: 24, border: '1px solid var(--glass-border)', padding: '8px', overflow: 'hidden' }}>
          <table className="premium-table">
            <thead>
              <tr>
                <th style={{ width: '24%', textAlign: 'left' }}>Agency</th>
                <th style={{ width: '22%', textAlign: 'left' }}>Owner</th>
                <th style={{ width: '12%', textAlign: 'center' }}>Code</th>
                <th style={{ width: '10%', textAlign: 'center' }}>Commission</th>
                <th style={{ width: '12%', textAlign: 'center' }}>Hosts</th>
                <th style={{ width: '10%', textAlign: 'center' }}>Status</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(agency => (
                <tr key={agency.id} className="row-premium">
                  {/* Agency Name */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: 12,
                        background: 'var(--input-bg)', color: 'var(--accent-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 800, fontSize: '1rem', border: '1px solid var(--glass-border)',
                        flexShrink: 0
                      }}>
                        {(agency.name || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                          {agency.name || (agency.owner ? agency.owner.name : 'Agency')}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          Created: {new Date(agency.createdAt).toLocaleDateString()}
                          {agency.badyName && (
                            <span style={{ marginLeft: 8, padding: '1px 6px', borderRadius: 6, background: 'rgba(14,165,233,0.12)', color: '#0284c7', fontWeight: 700 }}>
                              Bady: {agency.badyName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  {/* Owner */}
                  <td>
                    {agency.owner ? (
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{agency.owner.name || 'Unnamed'}</span>
                          <span style={{ fontSize: '0.65rem', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>User</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'monospace', marginTop: 2 }}>
                          {agency.owner.phone || agency.owner.email || ('ID: ' + agency.owner.id)}
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>System / Direct</span>
                    )}
                  </td>
                  {/* Code */}
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge-code">{agency.code}</span>
                  </td>
                  {/* Commission */}
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge-comm">{((agency.commissionRate || 0) * 100).toFixed(0)}%</span>
                  </td>
                  {/* Host Count */}
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <span className="badge-hosts">
                        <Users size={12} />
                        {agency.approvedCount ?? 0} / {agency.hostCount ?? 0}
                      </span>
                    </div>
                  </td>
                  {/* Status */}
                  <td style={{ textAlign: 'center' }}>
                    <span className={`status-pill-ag ${agency.status}`}>
                      {agency.status === 'pending'  && <AlertCircle size={11} />}
                      {agency.status === 'active'   && <CheckCircle  size={11} />}
                      {agency.status === 'rejected' && <XCircle      size={11} />}
                      {agency.status?.toUpperCase()}
                    </span>
                  </td>
                  {/* Actions */}
                  <td style={{ textAlign: 'right' }}>
                    <div className="ops-cluster" style={{ justifyContent: 'flex-end', gap: 8 }}>
                      {agency.status === 'pending' && canApprove ? (
                        <>
                          <button
                            className="op-btn edit"
                            onClick={() => handleApprove(agency.id, 'active')}
                            title="Approve Agency"
                            style={{ borderRadius: 10, background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}
                          >
                            <CheckCircle size={17} />
                          </button>
                          <button
                            className="op-btn delete"
                            onClick={() => openRejectModal(agency)}
                            title="Reject Agency"
                            style={{ borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}
                          >
                            <XCircle size={17} />
                          </button>
                        </>
                      ) : (
                        agency.status === 'active' ? (
                          <button
                            className="op-btn edit"
                            onClick={async () => {
                              try {
                                const res = await adminService.getAgencyLink(agency.id);
                                if (res.data.statusCode === 1) {
                                  await navigator.clipboard.writeText(res.data.data.link);
                                  toast.success('Recruitment link copied to clipboard!');
                                }
                              } catch (err) {
                                toast.error('Failed to get recruitment link');
                              }
                            }}
                            title="Copy Recruitment Link"
                            style={{ borderRadius: 10, background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.2)' }}
                          >
                            <Link2 size={17} />
                          </button>
                        ) : (
                          <button
                            className="op-btn"
                            disabled
                            title="Already Processed"
                            style={{ borderRadius: 10, opacity: 0.35, cursor: 'not-allowed' }}
                          >
                            <ShieldCheck size={17} />
                          </button>
                        )
                      )}
                      {canApprove && (
                        <button
                          className="op-btn delete"
                          onClick={() => handleDeleteAgency(agency.id)}
                          title="Remove Agency"
                          style={{ borderRadius: 10, background: 'transparent', color: '#ef4444', border: '1px dashed #ef4444' }}
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Rejection Modal ─────────────────────────────────────────────────── */}
      {showRejectModal && selectedAgency && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            background: '#fff', width: '100%', maxWidth: '440px', borderRadius: '24px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden'
          }} className="zoom-in">
            <div style={{ background: '#fef2f2', padding: '24px', textAlign: 'center', borderBottom: '1px solid #fee2e2' }}>
              <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
                <AlertCircle size={32} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#991b1b' }}>Reject Agency</h3>
              <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem', color: '#b91c1c' }}>
                You are about to reject the application for <strong>{selectedAgency.name}</strong>.
              </p>
            </div>
            
            <div style={{ padding: '24px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
                Reason for Rejection <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea 
                value={feedback}
                onChange={e => setFeedback(e.target.value)}
                placeholder="e.g. Agency name does not meet requirements..."
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: '12px', border: '2px solid #e2e8f0',
                  fontSize: '0.95rem', minHeight: '120px', resize: 'vertical', outline: 'none',
                  transition: 'border-color 0.2s', background: '#f8fafc', color: '#0f172a', fontFamily: 'inherit'
                }}
                onFocus={e => e.currentTarget.style.borderColor = '#ef4444'}
                onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'}
              />
              
              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button 
                  onClick={() => setShowRejectModal(false)}
                  style={{ flex: 1, padding: '12px', background: '#f1f5f9', border: 'none', color: '#475569', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseOver={e => e.currentTarget.style.background = '#e2e8f0'}
                  onMouseOut={e => e.currentTarget.style.background = '#f1f5f9'}
                  disabled={processing}
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleApprove(selectedAgency.id, 'rejected', feedback)}
                  disabled={!feedback.trim() || processing}
                  style={{ flex: 1, padding: '12px', background: '#ef4444', border: 'none', color: '#fff', borderRadius: '12px', fontWeight: 700, cursor: !feedback.trim() || processing ? 'not-allowed' : 'pointer', opacity: !feedback.trim() || processing ? 0.6 : 1, transition: 'background 0.2s', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                  onMouseOver={e => { if(!(!feedback.trim() || processing)) e.currentTarget.style.background = '#dc2626'; }}
                  onMouseOut={e => { if(!(!feedback.trim() || processing)) e.currentTarget.style.background = '#ef4444'; }}
                >
                  {processing ? <RefreshCw size={18} className="spin" /> : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgencyHub;
