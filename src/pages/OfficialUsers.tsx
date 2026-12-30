import React, { useEffect, useState } from 'react';
import { adminService } from '../services/api';
import {
  ShieldCheck, CheckCircle, XCircle, Search, UserPlus,
  Users, Briefcase, Power, RefreshCw, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../styles/UserManagement.css';

const OfficialUsers: React.FC = () => {
  const [officials, setOfficials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    country: 'India',
    magicId: '',
    password: '',
    confirmPassword: '',
  });

  const fetchOfficials = async () => {
    try {
      setLoading(true);
      const res = await adminService.getOfficials({
        status: statusFilter,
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
  }, [statusFilter]);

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
        password: form.password,
      });
      toast.success('Official User added! They can now log in on User Panel (users.qobo1live.in) and add Super Admins.');
      setShowAddModal(false);
      setForm({
        fullName: '',
        phone: '',
        email: '',
        country: 'India',
        magicId: '',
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

  const handleToggleStatus = async (official: any) => {
    const nextStatus = official.status === 'active' ? 'inactive' : 'active';
    try {
      await adminService.toggleOfficialStatus(official.id, nextStatus);
      toast.success(`Official User marked as ${nextStatus}`);
      fetchOfficials();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const filteredOfficials = officials.filter((o) => {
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
  const activeCount = officials.filter((o) => o.status === 'active').length;
  const totalSuperAdmins = officials.reduce((sum, o) => sum + (Number(o.superAdminCount) || 0), 0);
  const totalBadys = officials.reduce((sum, o) => sum + (Number(o.badyCount) || 0), 0);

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
            className="primary flex-center gap-2"
            onClick={() => setShowAddModal(true)}
          >
            <UserPlus size={18} />
            <span>Add Official User</span>
          </button>
        </div>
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
          {(['all', 'active', 'inactive'] as const).map((tab) => (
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
                <th style={{ padding: '14px 18px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Country</th>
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
                filteredOfficials.map((o) => (
                  <tr key={o.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 700, color: '#0f172a' }}>
                      <div>{o.fullName}</div>
                      {o.magicId && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Magic ID: {o.magicId}</div>}
                    </td>
                    <td style={{ padding: '14px 18px', color: '#334155', fontSize: '0.88rem' }}>
                      <div style={{ fontWeight: 600 }}>{o.phone || '-'}</div>
                      {o.email && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{o.email}</div>}
                    </td>
                    <td style={{ padding: '14px 18px', color: '#475569' }}>{o.country || '-'}</td>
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
                          background: o.status === 'active' ? '#dcfce7' : '#fee2e2',
                          color: o.status === 'active' ? '#15803d' : '#b91c1c',
                        }}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <button
                        type="button"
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
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Official User Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowAddModal(false)}>
          <div style={{ background: '#ffffff', borderRadius: '18px', maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserPlus size={20} color="#6366f1" /> Add Official User
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOfficial} style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#eef2ff', border: '1px solid #c7d2fe', color: '#3730a3', fontSize: '0.84rem', fontWeight: 600 }}>
                Official Users log in on the User Panel (users.qobo1live.in) and can add/approve Super Admins under them.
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

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>MAGIC ID</label>
                  <input value={form.magicId} onChange={(e) => setForm({ ...form, magicId: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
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
                  <ShieldCheck size={16} /> {submitting ? 'Creating...' : 'Create Official User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfficialUsers;
