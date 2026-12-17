import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { 
  Shield, UserPlus, Lock, Mail, Trash2, Edit3, 
  Search, Power, Key, Users, CheckCircle, XCircle, AlertTriangle,
  Eye, Headphones, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../styles/UserManagement.css';

const StaffManagement: React.FC = () => {
  const [sectionTab, setSectionTab] = useState<'admins' | 'portal_staff'>('admins');
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Monitor & CS (User Panel Staff) State
  const [portalStaff, setPortalStaff] = useState<any[]>([]);
  const [portalStaffLoading, setPortalStaffLoading] = useState(false);
  const [portalRoleFilter, setPortalRoleFilter] = useState<'all' | 'monitor' | 'cs'>('all');
  const [portalSearch, setPortalSearch] = useState('');
  const [showPortalModal, setShowPortalModal] = useState(false);
  const [portalSubmitting, setPortalSubmitting] = useState(false);
  const [portalForm, setPortalForm] = useState({
    role: 'monitor' as 'monitor' | 'cs',
    fullName: '',
    phone: '',
    email: '',
    magicId: '',
    country: 'India',
    password: '',
    confirmPassword: '',
  });
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedAdmin, setSelectedAdmin] = useState<any>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('sub_admin');
  const [status, setStatus] = useState('active');

  // Delete confirmation modal state
  const [adminToDelete, setAdminToDelete] = useState<any>(null);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const res = await adminService.getAdmins();
      setAdmins(res.data.data || []);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load administrative staff roster.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPortalStaff = async () => {
    try {
      setPortalStaffLoading(true);
      const res = await adminService.getPortalStaff({
        role: portalRoleFilter,
        search: portalSearch.trim() || undefined,
      });
      setPortalStaff(res.data?.data || []);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load Monitor & CS staff accounts.');
    } finally {
      setPortalStaffLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  useEffect(() => {
    if (sectionTab === 'portal_staff') {
      fetchPortalStaff();
    }
  }, [sectionTab, portalRoleFilter]);

  const handleCreatePortalStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portalForm.fullName.trim() || !portalForm.phone.trim() || !portalForm.password) {
      toast.error('Full Name, Mobile Number, and Password are required.');
      return;
    }
    if (portalForm.password !== portalForm.confirmPassword) {
      toast.error('Password and Confirm Password do not match.');
      return;
    }
    setPortalSubmitting(true);
    try {
      await adminService.createPortalStaff({
        role: portalForm.role,
        fullName: portalForm.fullName.trim(),
        phone: portalForm.phone.trim(),
        email: portalForm.email.trim() || undefined,
        magicId: portalForm.magicId.trim() || undefined,
        country: portalForm.country.trim() || 'India',
        password: portalForm.password,
      });
      toast.success(`${portalForm.role === 'monitor' ? 'Monitor ID' : 'CS Support'} account created! They can log in on User Panel (users.qobo1live.in).`);
      setShowPortalModal(false);
      setPortalForm({
        role: portalForm.role,
        fullName: '',
        phone: '',
        email: '',
        magicId: '',
        country: 'India',
        password: '',
        confirmPassword: '',
      });
      fetchPortalStaff();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create Monitor/CS account.');
    } finally {
      setPortalSubmitting(false);
    }
  };

  const handleTogglePortalStaffStatus = async (staff: any) => {
    const nextStatus = staff.status === 'active' ? 'inactive' : 'active';
    try {
      await adminService.togglePortalStaffStatus(staff.id, nextStatus);
      toast.success(`Account marked as ${nextStatus}`);
      fetchPortalStaff();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleOpenModal = (mode: 'create' | 'edit', admin?: any) => {
    setModalMode(mode);
    if (mode === 'edit' && admin) {
      setSelectedAdmin(admin);
      setName(admin.name || '');
      setEmail(admin.email || '');
      setPassword(''); // keep blank unless modifying
      setRole(admin.role || 'sub_admin');
      setStatus(admin.status || 'active');
    } else {
      setSelectedAdmin(null);
      setName('');
      setEmail('');
      setPassword('');
      setRole('sub_admin');
      setStatus('active');
    }
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error('Name and Email are required.');
      return;
    }

    if (modalMode === 'create' && !password) {
      toast.error('Password is required for new accounts.');
      return;
    }

    try {
      const payload: any = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        status
      };

      if (password) {
        payload.password = password;
      }

      if (modalMode === 'create') {
        await adminService.manageAdmin('create', payload);
        toast.success(`Staff member '${name}' successfully onboarded.`);
      } else {
        await adminService.manageAdmin('update', payload, selectedAdmin.id);
        toast.success(`Administrative credentials for '${name}' updated.`);
      }
      
      setIsModalOpen(false);
      fetchAdmins();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Action rejected by security node.');
    }
  };

  const handleToggleStatus = async (admin: any) => {
    const nextStatus = admin.status === 'active' ? 'inactive' : 'active';
    try {
      await adminService.manageAdmin('update', { status: nextStatus }, admin.id);
      toast.success(`Access authorization set to ${nextStatus.toUpperCase()} for ${admin.name}`);
      fetchAdmins();
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to change authorization status.');
    }
  };

  const handleDeleteAdmin = async () => {
    if (!adminToDelete) return;
    try {
      await adminService.manageAdmin('delete', {}, adminToDelete.id);
      toast.success(`Staff record for '${adminToDelete.name}' successfully purged.`);
      setAdminToDelete(null);
      fetchAdmins();
    } catch (err: any) {
      console.error(err);
      toast.error('Declassification failed. Record could not be removed.');
    }
  };

  const filteredAdmins = admins.filter(admin => 
    (admin.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (admin.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Stats calculation
  const totalCount = admins.length;
  const activeCount = admins.filter(a => a.status === 'active').length;
  const inactiveCount = admins.filter(a => a.status !== 'active').length;

  return (
    <div className="user-management fade-in tasks-page">
      {/* Premium Header */}
      <div className="header-actions">
        <div>
          <h2 className="page-title">Staff Authority</h2>
          <p className="subtitle">Manage Admin accounts and Monitor ID / CS Support accounts (User Panel)</p>
        </div>
        {sectionTab === 'admins' ? (
          <button className="primary flex-center gap-2" onClick={() => handleOpenModal('create')}>
            <UserPlus size={18} />
            <span>Onboard Staff</span>
          </button>
        ) : (
          <button className="primary flex-center gap-2" onClick={() => setShowPortalModal(true)}>
            <UserPlus size={18} />
            <span>Add Monitor / CS</span>
          </button>
        )}
      </div>

      {/* Section Tabs */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '2px solid #e2e8f0', marginBottom: '24px', paddingBottom: '2px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSectionTab('admins')}
          style={{
            padding: '10px 20px',
            background: 'transparent',
            border: 'none',
            borderBottom: sectionTab === 'admins' ? '3px solid #6366f1' : '3px solid transparent',
            color: sectionTab === 'admins' ? '#6366f1' : '#64748b',
            fontWeight: 800,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Shield size={17} /> Admin Accounts
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('portal_staff')}
          style={{
            padding: '10px 20px',
            background: 'transparent',
            border: 'none',
            borderBottom: sectionTab === 'portal_staff' ? '3px solid #6366f1' : '3px solid transparent',
            color: sectionTab === 'portal_staff' ? '#6366f1' : '#64748b',
            fontWeight: 800,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Eye size={17} /> Monitor ID &amp; CS Staff (User Panel)
        </button>
      </div>

      {sectionTab === 'portal_staff' ? (
        <>
          <div style={{ padding: '12px 16px', borderRadius: '12px', background: '#eef2ff', border: '1px solid #c7d2fe', color: '#3730a3', fontSize: '0.88rem', fontWeight: 600, marginBottom: '20px' }}>
            Monitor ID &amp; CS Support users log in exclusively on the <strong>User Panel (users.qobo1live.in)</strong> — they do not have Admin Panel login access.
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              {([
                { id: 'all', label: 'All Staff' },
                { id: 'monitor', label: 'Monitor ID' },
                { id: 'cs', label: 'CS Support' }
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPortalRoleFilter(f.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: portalRoleFilter === f.id ? 'none' : '1px solid #e2e8f0',
                    background: portalRoleFilter === f.id ? '#6366f1' : '#ffffff',
                    color: portalRoleFilter === f.id ? '#ffffff' : '#475569',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="search-bar compact" style={{ maxWidth: '340px', width: '100%' }}>
              <Search size={17} />
              <input
                placeholder="Search Monitor / CS by name, phone..."
                value={portalSearch}
                onChange={(e) => setPortalSearch(e.target.value)}
              />
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 15px -5px rgba(0,0,0,0.05)' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '14px 20px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Name</th>
                    <th style={{ padding: '14px 20px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Role</th>
                    <th style={{ padding: '14px 20px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Phone / Email</th>
                    <th style={{ padding: '14px 20px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Managed Under</th>
                    <th style={{ padding: '14px 20px', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Status</th>
                    <th style={{ padding: '14px 20px', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {portalStaffLoading ? (
                    <tr><td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>Loading Monitor &amp; CS staff...</td></tr>
                  ) : portalStaff
                    .filter((s) => {
                      if (!portalSearch.trim()) return true;
                      const q = portalSearch.toLowerCase();
                      return (s.fullName || '').toLowerCase().includes(q) || (s.phone || '').toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q);
                    })
                    .map((s) => (
                      <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 20px', fontWeight: 700, color: '#0f172a' }}>
                          <div>{s.fullName}</div>
                          {s.magicId && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Magic ID: {s.magicId}</div>}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800,
                            background: s.role === 'monitor' ? '#e0f2fe' : '#f3e8ff',
                            color: s.role === 'monitor' ? '#0369a1' : '#7e22ce'
                          }}>
                            {s.role === 'monitor' ? <Eye size={12} /> : <Headphones size={12} />}
                            {s.role === 'monitor' ? 'MONITOR ID' : 'CS SUPPORT'}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px', color: '#334155', fontSize: '0.88rem' }}>
                          <div style={{ fontWeight: 600 }}>{s.phone || '-'}</div>
                          {s.email && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{s.email}</div>}
                        </td>
                        <td style={{ padding: '14px 20px', color: '#475569', fontSize: '0.85rem' }}>{s.ownerName || 'Admin'}</td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{
                            padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase',
                            background: s.status === 'active' ? '#dcfce7' : '#fee2e2',
                            color: s.status === 'active' ? '#15803d' : '#b91c1c'
                          }}>
                            {s.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => handleTogglePortalStaffStatus(s)}
                            style={{
                              padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff',
                              color: s.status === 'active' ? '#dc2626' : '#16a34a', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', gap: '5px'
                            }}
                          >
                            <Power size={13} /> {s.status === 'active' ? 'Disable' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  {!portalStaffLoading && portalStaff.length === 0 && (
                    <tr><td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>No Monitor ID or CS Support staff found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>

      {/* Row 1: Spacing and metrics */}
      <div className="stats-row mb-6">
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-blue">TOTAL ROSTER</span>
            <span className="value">{totalCount}</span>
          </div>
          <div className="stat-icon">
            <Users size={32} color="#94a3b8" />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-green">ACTIVE OVERSEERS</span>
            <span className="value">{activeCount}</span>
          </div>
          <div className="stat-icon">
            <CheckCircle size={32} color="#10b981" />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <span className="label label-gray">DEACTIVATED NODES</span>
            <span className="value">{inactiveCount}</span>
          </div>
          <div className="stat-icon">
            <XCircle size={32} color="#ef4444" />
          </div>
        </div>
      </div>

      {/* Roster Controls */}
      <div className="table-header-row mb-6">
        <div className="search-bar compact" style={{ maxWidth: '400px', width: '100%' }}>
          <Search size={18} />
          <input 
            placeholder="Search by name or email signature..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Staff Roster Grid */}
      {loading ? (
        <div className="flex-center py-20" style={{ color: '#475569', fontWeight: 700 }}>
          Retrieving secure staff catalog...
        </div>
      ) : (
        <div className="bento-grid">
          {filteredAdmins.map((admin) => (
            <div key={admin.id} className="bento-card-premium" style={{ height: 'auto', minHeight: '300px' }}>
              <div className="card-payload">
                <div className="card-top-identity">
                  <span className={`card-type-badge ${
                    admin.role === 'super_admin' ? 'one_time' : 
                    admin.role === 'sub_admin' ? 'weekly' : 'daily'
                  }`}>
                    {admin.role.replace('_', ' ')}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <span className={`status-pill ${admin.status === 'active' ? 'active' : ''}`}>
                      {admin.status}
                    </span>
                  </div>
                </div>

                <h4 className="mission-title-highdef" style={{ margin: '10px 0 5px 0' }}>
                  {admin.name || 'Admin Node'}
                </h4>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.9rem', marginBottom: '20px' }}>
                  <Mail size={14} /> <span>{admin.email}</span>
                </div>

                <div className="border-t pt-4 mt-auto">
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '12px' }}>
                    Access Protocols
                  </div>
                  
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', color: '#0f172a', fontWeight: 700, fontSize: '0.8rem' }}>
                    {admin.role === 'admin' && (
                      <>
                        <span style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '4px 8px' }}>FULL_ROOT_ACCESS</span>
                        <span style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '4px 8px' }}>ALL_MENUS</span>
                      </>
                    )}
                    {admin.role === 'super_admin' && (
                      <>
                        <span style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '4px 8px' }}>AGENCY_APPROVAL</span>
                        <span style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '4px 8px' }}>HOST_APPROVAL</span>
                      </>
                    )}
                    {admin.role === 'user' && (
                      <span style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '4px 8px' }}>NO_ACCESS</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="card-action-bar-glass">
                <button 
                  className="op-btn edit" 
                  title="Toggle Authorization Status" 
                  onClick={() => handleToggleStatus(admin)}
                  style={{ color: admin.status === 'active' ? '#ef4444' : '#10b981' }}
                >
                  <Power size={16} />
                </button>
                
                <div className="action-set">
                  <button 
                    className="op-btn edit" 
                    title="Modify Admin Account" 
                    onClick={() => handleOpenModal('edit', admin)}
                  >
                    <Edit3 size={16} />
                  </button>
                  <button 
                    className="op-btn delete" 
                    title="Revoke Admin Credentials" 
                    onClick={() => setAdminToDelete(admin)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filteredAdmins.length === 0 && (
            <div className="bento-card wide empty-state col-span-full">
              <div className="empty-content">
                <Shield size={64} className="empty-icon-ghost" />
                <p className="empty-text">No administrative accounts match your search parameters.</p>
                <button className="primary mt-6" onClick={() => handleOpenModal('create')}>Create New Authority</button>
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}

      {/* Create Monitor / CS Modal */}
      {showPortalModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowPortalModal(false)}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '520px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>Add Monitor ID / CS Support</h3>
              <button type="button" onClick={() => setShowPortalModal(false)} style={{ border: 'none', background: '#f1f5f9', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleCreatePortalStaff} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>STAFF ROLE *</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setPortalForm({ ...portalForm, role: 'monitor' })}
                    style={{
                      flex: 1, padding: '10px', borderRadius: '10px', fontWeight: 800, cursor: 'pointer',
                      border: portalForm.role === 'monitor' ? '2px solid #6366f1' : '1px solid #cbd5e1',
                      background: portalForm.role === 'monitor' ? '#eef2ff' : '#fff',
                      color: portalForm.role === 'monitor' ? '#4338ca' : '#475569'
                    }}
                  >
                    Monitor ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalForm({ ...portalForm, role: 'cs' })}
                    style={{
                      flex: 1, padding: '10px', borderRadius: '10px', fontWeight: 800, cursor: 'pointer',
                      border: portalForm.role === 'cs' ? '2px solid #6366f1' : '1px solid #cbd5e1',
                      background: portalForm.role === 'cs' ? '#eef2ff' : '#fff',
                      color: portalForm.role === 'cs' ? '#4338ca' : '#475569'
                    }}
                  >
                    CS Support
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>FULL NAME *</label>
                  <input required value={portalForm.fullName} onChange={(e) => setPortalForm({ ...portalForm, fullName: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>MOBILE NUMBER *</label>
                  <input required value={portalForm.phone} onChange={(e) => setPortalForm({ ...portalForm, phone: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>EMAIL</label>
                  <input type="email" value={portalForm.email} onChange={(e) => setPortalForm({ ...portalForm, email: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>MAGIC ID</label>
                  <input value={portalForm.magicId} onChange={(e) => setPortalForm({ ...portalForm, magicId: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>PASSWORD *</label>
                  <input type="password" required value={portalForm.password} onChange={(e) => setPortalForm({ ...portalForm, password: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>CONFIRM PASSWORD *</label>
                  <input type="password" required value={portalForm.confirmPassword} onChange={(e) => setPortalForm({ ...portalForm, confirmPassword: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowPortalModal(false)} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', background: '#f1f5f9', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={portalSubmitting} style={{ padding: '10px 18px', borderRadius: '8px', border: 'none', background: '#6366f1', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {portalSubmitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Onboard / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ borderRadius: '0px', border: '1px solid #0f172a', padding: '30px' }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a', marginBottom: '8px' }}>
              {modalMode === 'create' ? 'Onboard Staff Member' : 'Modify Credentials'}
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '24px' }}>
              Assign roles and direct node authority credentials.
            </p>

            <form onSubmit={handleFormSubmit}>
              <div className="form-group mb-4">
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Full Name
                </label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="e.g. Johnathan Vance"
                  required
                  style={{ borderRadius: '0px', border: '1px solid #cbd5e1', padding: '12px', width: '100%', fontWeight: 700 }}
                />
              </div>

              <div className="form-group mb-4">
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Email Address
                </label>
                <input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder="e.g. j.vance@qobo1.com"
                  required
                  style={{ borderRadius: '0px', border: '1px solid #cbd5e1', padding: '12px', width: '100%', fontWeight: 700 }}
                />
              </div>

              <div className="form-group mb-4">
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Password {modalMode === 'edit' && '(Leave blank to retain current)'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type="password" 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    placeholder={modalMode === 'create' ? 'Set security password' : '••••••••'}
                    required={modalMode === 'create'}
                    style={{ borderRadius: '0px', border: '1px solid #cbd5e1', padding: '12px', width: '100%', fontWeight: 700 }}
                  />
                  <Key size={16} style={{ position: 'absolute', right: '14px', top: '15px', color: '#94a3b8' }} />
                </div>
              </div>

              <div className="form-group mb-4">
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Administrative Role
                </label>
                <select 
                  value={role} 
                  onChange={(e) => setRole(e.target.value)}
                  style={{ borderRadius: '0px', border: '1px solid #cbd5e1', padding: '12px', width: '100%', fontWeight: 700, background: '#fff' }}
                >
                  <option value="admin">Admin (All Menu Rights)</option>
                  <option value="super_admin">Super Admin (Full Access)</option>
                  <option value="user">User (No Menu Access)</option>
                </select>
              </div>

              <div className="form-group mb-6">
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Access Authorization
                </label>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)}
                  style={{ borderRadius: '0px', border: '1px solid #cbd5e1', padding: '12px', width: '100%', fontWeight: 700, background: '#fff' }}
                >
                  <option value="active">Active (Access Allowed)</option>
                  <option value="inactive">Inactive (Access Suspended)</option>
                </select>
              </div>

              <div className="modal-footer" style={{ marginTop: '24px' }}>
                <button type="button" className="secondary-btn" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-btn">
                  {modalMode === 'create' ? 'Initialize Staff' : 'Apply Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {adminToDelete && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ borderRadius: '0px', border: '1px solid #ef4444', padding: '30px', maxWidth: '450px' }}>
            <div className="flex-center" style={{ color: '#ef4444', marginBottom: '16px' }}>
              <AlertTriangle size={48} />
            </div>
            
            <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', textAlign: 'center', marginBottom: '8px' }}>
              Revoke Node Authority?
            </h3>
            
            <p style={{ color: '#64748b', fontSize: '0.9rem', textAlign: 'center', lineHeight: '1.6', marginBottom: '24px' }}>
              You are about to permanently purge the administrative credentials for <strong>{adminToDelete.name}</strong> ({adminToDelete.email}). This action is irreversible.
            </p>

            <div className="modal-footer" style={{ marginTop: '24px' }}>
              <button className="secondary-btn" onClick={() => setAdminToDelete(null)}>
                Retain Access
              </button>
              <button className="primary-btn" onClick={handleDeleteAdmin} style={{ background: '#ef4444', borderColor: '#ef4444' }}>
                Revoke & Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffManagement;
