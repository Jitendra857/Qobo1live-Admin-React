import React, { useEffect, useState } from 'react';
import { adminService, BACKEND_URL } from '../services/api';
import {
  Briefcase, CheckCircle, XCircle, Clock, Search, UserPlus,
  Users, Building2, Eye, Power, ShieldCheck, RefreshCw, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { SearchableSelect } from '../components/SearchableSelect';
import '../styles/UserManagement.css';

const BadyManagement: React.FC = () => {
  const [badys, setBadys] = useState<any[]>([]);
  const [superAdmins, setSuperAdmins] = useState<any[]>([]);
  const [officials, setOfficials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'rejected'>('all');
  const [selectedOfficial, setSelectedOfficial] = useState<string>('all');
  const [selectedSuperAdmin, setSelectedSuperAdmin] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docPreview, setDocPreview] = useState<{ title: string; url: string } | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    country: 'India',
    magicId: '',
    experience: '',
    superAdminId: '',
    password: '',
    confirmPassword: '',
  });

  const resolveMediaUrl = (path?: string | null) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `${BACKEND_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [badysRes, adminsRes, portalSaRes, officialsRes] = await Promise.allSettled([
        adminService.getBadys({
          status: statusFilter,
          search: search.trim() || undefined,
          superAdmin: selectedSuperAdmin !== 'all' ? selectedSuperAdmin : undefined,
          official: selectedOfficial !== 'all' ? selectedOfficial : undefined,
        }),
        adminService.getSuperAdmins(),
        adminService.getPortalSuperAdmins({ status: 'all' }),
        adminService.getOfficials({ status: 'all' }),
      ]);

      if (badysRes.status === 'fulfilled') {
        setBadys(badysRes.value.data?.data || []);
      } else {
        toast.error('Failed to load Bady directory');
      }

      const mergedSas: any[] = [];
      const seenSa = new Set<string>();
      if (portalSaRes.status === 'fulfilled') {
        (portalSaRes.value.data?.data || []).forEach((p: any) => {
          seenSa.add(p.id);
          if (p.email) seenSa.add(String(p.email).toLowerCase());
          if (p.phone) seenSa.add(String(p.phone));
          mergedSas.push({ id: p.id, name: p.fullName, email: p.email || p.phone, whatsapp: p.phone, role: 'super_admin' });
        });
      }
      if (adminsRes.status === 'fulfilled') {
        const list = adminsRes.value.data?.data || [];
        list.filter((a: any) => a.role === 'super_admin').forEach((a: any) => {
          const ek = a.email ? String(a.email).toLowerCase() : '';
          const pk = (a.whatsapp || a.phone) ? String(a.whatsapp || a.phone) : '';
          if (seenSa.has(a.id) || (ek && seenSa.has(ek)) || (pk && seenSa.has(pk))) return;
          mergedSas.push(a);
        });
      }
      setSuperAdmins(mergedSas);

      if (officialsRes.status === 'fulfilled') {
        setOfficials(officialsRes.value.data?.data || []);
      }
    } catch {
      toast.error('Failed to load Bady data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter, selectedSuperAdmin, selectedOfficial]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleCreateDirect = async (e: React.FormEvent) => {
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
      await adminService.createBadyDirect({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        country: form.country.trim() || 'India',
        magicId: form.magicId.trim() || undefined,
        experience: form.experience.trim() || undefined,
        superAdminId: form.superAdminId || undefined,
        password: form.password,
      });
      toast.success('Bady added & activated! They can log in on the User Panel immediately.');
      setShowAddModal(false);
      setForm({
        fullName: '',
        phone: '',
        email: '',
        country: 'India',
        magicId: '',
        experience: '',
        superAdminId: '',
        password: '',
        confirmPassword: '',
      });
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add Bady');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcess = async (id: string, nextStatus: 'approved' | 'rejected' | 'active' | 'inactive') => {
    try {
      await adminService.processBady(id, nextStatus);
      toast.success(`Bady status updated to ${nextStatus}`);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update Bady status');
    }
  };

  const filteredBadys = badys.filter((b) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (b.fullName || '').toLowerCase().includes(q) ||
      (b.phone || '').toLowerCase().includes(q) ||
      (b.email || '').toLowerCase().includes(q) ||
      (b.magicId || '').toLowerCase().includes(q) ||
      (b.superAdminName || '').toLowerCase().includes(q)
    );
  });

  const totalCount = badys.length;
  const activeCount = badys.filter((b) => b.status === 'active').length;
  const pendingCount = badys.filter((b) => b.status === 'pending').length;
  const totalAgenciesLinked = badys.reduce((sum, b) => sum + (Number(b.agencyCount) || 0), 0);

  return (
    <div className="user-management fade-in">
      <div className="header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Briefcase size={28} color="#6366f1" />
            Bady (BD) Management
          </h2>
          <p className="subtitle">
            Manage Business Development partners in the hierarchy: <strong>Super Admin → Bady → Agency → Host</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchData}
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
            className="primary flex-center gap-2"
            onClick={() => setShowAddModal(true)}
          >
            <UserPlus size={18} />
            <span>Add Bady</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-row mb-6">
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-blue">TOTAL BADYS</span>
            <span className="value">{totalCount}</span>
          </div>
          <div className="stat-icon"><Users size={30} color="#6366f1" /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-green">ACTIVE BADYS</span>
            <span className="value">{activeCount}</span>
          </div>
          <div className="stat-icon"><CheckCircle size={30} color="#10b981" /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-gray">PENDING APPROVAL</span>
            <span className="value">{pendingCount}</span>
          </div>
          <div className="stat-icon"><Clock size={30} color="#f59e0b" /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-blue">LINKED AGENCIES</span>
            <span className="value">{totalAgenciesLinked}</span>
          </div>
          <div className="stat-icon"><Building2 size={30} color="#0ea5e9" /></div>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px', background: '#ffffff', padding: '18px 20px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['all', 'pending', 'active', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              style={{
                padding: '8px 16px',
                borderRadius: '10px',
                border: statusFilter === tab ? 'none' : '1px solid #e2e8f0',
                background: statusFilter === tab ? '#6366f1' : '#f8fafc',
                color: statusFilter === tab ? '#ffffff' : '#475569',
                fontWeight: 700,
                fontSize: '0.85rem',
                textTransform: 'capitalize',
                cursor: 'pointer'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 360px', justifyContent: 'flex-end' }}>
          {officials.length > 0 && (
            <div style={{ minWidth: '210px' }}>
              <SearchableSelect
                value={selectedOfficial}
                onChange={(val) => {
                  setSelectedOfficial(val);
                  setSelectedSuperAdmin('all');
                }}
                placeholder="All Official Users"
                options={[
                  { value: 'all', label: 'All Official Users' },
                  ...officials.map((o) => ({
                    value: o.id,
                    label: `Official: ${o.fullName} (${o.phone || o.email || ''})`,
                  })),
                ]}
              />
            </div>
          )}

          <div style={{ minWidth: '220px' }}>
            <SearchableSelect
              value={selectedSuperAdmin}
              onChange={(val) => setSelectedSuperAdmin(val)}
              placeholder="All Super Admins"
              options={[
                { value: 'all', label: 'All Super Admins' },
                ...superAdmins.map((sa) => ({
                  value: sa.id,
                  label: `${sa.name || sa.email} (${sa.whatsapp || sa.email})`,
                })),
              ]}
            />
          </div>

          <form onSubmit={handleSearchSubmit} className="search-bar compact" style={{ maxWidth: '300px', width: '100%' }}>
            <Search size={16} />
            <input
              placeholder="Search Bady name, phone, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 15px -5px rgba(0,0,0,0.05)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Bady Name</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Phone / Email</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Official / Super Admin</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Country</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Agencies</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Docs</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Status</th>
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                    Loading Badys...
                  </td>
                </tr>
              ) : filteredBadys.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    No Badys found.
                  </td>
                </tr>
              ) : (
                filteredBadys.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 700, color: '#0f172a' }}>
                      <div>{b.fullName}</div>
                      {b.magicId && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Magic ID: {b.magicId}</div>}
                    </td>
                    <td style={{ padding: '14px 18px', color: '#334155', fontSize: '0.88rem' }}>
                      <div style={{ fontWeight: 600 }}>{b.phone || '-'}</div>
                      {b.email && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{b.email}</div>}
                    </td>
                    <td style={{ padding: '14px 18px', color: '#334155', fontSize: '0.88rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                        {b.superAdminName ? (
                          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#eef2ff', color: '#4338ca', fontSize: '0.76rem', fontWeight: 700 }}>
                            {b.parentRole === 'official' ? 'Official' : 'SA'}: {b.superAdminName}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>Direct / Admin</span>
                        )}
                        {b.officialName && b.parentRole !== 'official' && (
                          <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#f0fdf4', color: '#15803d', fontSize: '0.72rem', fontWeight: 700 }}>
                            Official: {b.officialName}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 18px', color: '#475569' }}>{b.country || '-'}</td>
                    <td style={{ padding: '14px 18px', fontWeight: 800, color: '#0f172a' }}>{b.agencyCount ?? 0}</td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {b.docFront && (
                          <button
                            type="button"
                            onClick={() => setDocPreview({ title: `${b.fullName} - ID Front`, url: resolveMediaUrl(b.docFront) })}
                            style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={12} /> Front
                          </button>
                        )}
                        {b.docBack && (
                          <button
                            type="button"
                            onClick={() => setDocPreview({ title: `${b.fullName} - ID Back`, url: resolveMediaUrl(b.docBack) })}
                            style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={12} /> Back
                          </button>
                        )}
                        {!b.docFront && !b.docBack && <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>—</span>}
                      </div>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '12px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          background: b.status === 'active' ? '#dcfce7' : b.status === 'pending' ? '#fef3c7' : '#fee2e2',
                          color: b.status === 'active' ? '#15803d' : b.status === 'pending' ? '#b45309' : '#b91c1c',
                        }}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        {b.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleProcess(b.id, 'approved')}
                              style={{ padding: '6px 10px', borderRadius: '8px', border: 'none', background: '#10b981', color: '#fff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <CheckCircle size={13} /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleProcess(b.id, 'rejected')}
                              style={{ padding: '6px 10px', borderRadius: '8px', border: 'none', background: '#ef4444', color: '#fff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <XCircle size={13} /> Reject
                            </button>
                          </>
                        )}
                        {b.status !== 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleProcess(b.id, b.status === 'active' ? 'inactive' : 'active')}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: b.status === 'active' ? '#dc2626' : '#16a34a',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Power size={13} /> {b.status === 'active' ? 'Disable' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Bady Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowAddModal(false)}>
          <div style={{ background: '#ffffff', borderRadius: '18px', maxWidth: '580px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserPlus size={20} color="#6366f1" /> Add Bady Directly
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateDirect} style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '0.84rem', fontWeight: 600 }}>
                Auto-approved immediately. Bady will log in on the User Panel (users.qobo1live.in).
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>ASSIGN TO SUPER ADMIN / OFFICIAL (OPTIONAL)</label>
                  <select
                    value={form.superAdminId}
                    onChange={(e) => setForm({ ...form, superAdminId: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.92rem' }}
                  >
                    <option value="">Direct under Main Admin</option>
                    {superAdmins.map((sa) => (
                      <option key={sa.id} value={sa.id}>Super Admin: {sa.name || sa.email} ({sa.whatsapp || sa.email})</option>
                    ))}
                    {officials.map((o) => (
                      <option key={o.id} value={o.id}>Official: {o.fullName} ({o.phone || o.email})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>FULL NAME *</label>
                  <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Bady name" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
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
                  <ShieldCheck size={16} /> {submitting ? 'Creating...' : 'Create Bady'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Doc Preview Modal */}
      {docPreview && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setDocPreview(null)}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '800px', width: '100%', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontWeight: 800 }}>{docPreview.title}</h4>
              <button type="button" onClick={() => setDocPreview(null)} style={{ border: 'none', background: '#e2e8f0', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '20px', display: 'flex', justifyContent: 'center', background: '#f8fafc' }}>
              <img src={docPreview.url} alt={docPreview.title} style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: '8px' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BadyManagement;
