import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Bookmark, Wallet, MapPin, LogOut, CheckCircle, XCircle, QrCode, TrendingUp, Users, Clock, AlertCircle, X, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import API from '../api/api';
import toast from 'react-hot-toast';

const OwnerDashboard = () => {
    const { user, logout } = useAuth();
    const { on, off } = useSocket();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('overview');
    const [bookings, setBookings] = useState([]);
    const [lots, setLots] = useState([]);
    const [analytics, setAnalytics] = useState({ daily: { total: 0 }, weekly: { total: 0 }, monthly: { total: 0 } });
    const [wallet, setWallet] = useState({ balance: 0, transactions: [] });
    const [checkInModal, setCheckInModal] = useState(null);
    const [token, setToken] = useState('');
    const [addLotModal, setAddLotModal] = useState(false);
    const [lotForm, setLotForm] = useState({ name: '', address: '', lng: '77.2090', lat: '28.6139', totalSlots: 10, pricePerHour: 50, amenities: '' });

    const fetchAll = useCallback(async () => {
        try {
            const [bRes, lRes, aRes, wRes] = await Promise.all([
                API.get('/bookings/owner'),
                API.get('/parking/my'),
                API.get('/payments/wallet/analytics'),
                API.get('/payments/wallet')
            ]);
            setBookings(bRes.data);
            setLots(lRes.data);
            setAnalytics(aRes.data);
            setWallet(wRes.data);
        } catch { }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    // Real-time new booking notification
    useEffect(() => {
        const handler = (booking) => {
            toast.success(`New booking from ${booking.userId?.name || 'a parker'}!`);
            setBookings(prev => [booking, ...prev]);
        };
        on('booking:new', handler);
        return () => off('booking:new', handler);
    }, [on, off]);

    const handleAccept = async (id) => {
        try {
            await API.patch(`/bookings/${id}/accept`);
            toast.success('Booking accepted');
            fetchAll();
        } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    };

    const handleDecline = async (id) => {
        try {
            await API.patch(`/bookings/${id}/decline`);
            toast('Booking declined', { icon: '❌' });
            fetchAll();
        } catch (e) { toast.error('Failed'); }
    };

    const handleCheckIn = async () => {
        try {
            await API.patch(`/bookings/${checkInModal}/checkin`, { token });
            toast.success('Check-in successful!');
            setCheckInModal(null); setToken('');
            fetchAll();
        } catch (e) { toast.error(e.response?.data?.message || 'Invalid token'); }
    };

    const handleCheckOut = async (id) => {
        try {
            await API.patch(`/bookings/${id}/checkout`);
            toast.success('Session ended. Payment due.');
            fetchAll();
        } catch (e) { toast.error('Failed'); }
    };

    const handleAddLot = async () => {
        try {
            await API.post('/parking', {
                ...lotForm,
                coordinates: [parseFloat(lotForm.lng), parseFloat(lotForm.lat)],
                totalSlots: parseInt(lotForm.totalSlots),
                pricePerHour: parseInt(lotForm.pricePerHour),
                amenities: lotForm.amenities.split(',').map(a => a.trim()).filter(Boolean)
            });
            toast.success('Parking lot listed!');
            setAddLotModal(false);
            fetchAll();
        } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    };

    const active = bookings.filter(b => b.status === 'active');
    const pending = bookings.filter(b => b.status === 'pending');
    const getStatusColor = (s) => ({ pending: 'amber', accepted: 'cyan', active: 'green', completed: 'violet', declined: 'red' }[s] || 'cyan');

    return (
        <div className="dash-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div style={{ marginBottom: '24px', padding: '0 4px' }}>
                    <Link to="/" className="logo">
                        <div className="logo-icon" style={{ background: 'linear-gradient(135deg, var(--amber), var(--rose))' }}>H</div>
                        Park<span style={{ color: 'var(--amber)' }}>Host</span>
                    </Link>
                </div>
                <div className="sidebar-label">Host Panel</div>
                {[
                    { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
                    { key: 'bookings', label: 'Bookings', icon: <Bookmark size={18} />, badge: pending.length },
                    { key: 'lots', label: 'My Lots', icon: <MapPin size={18} /> },
                    { key: 'wallet', label: 'Wallet', icon: <Wallet size={18} /> },
                ].map(item => (
                    <div key={item.key} className={`nav-item ${activeTab === item.key ? 'active' : ''}`} onClick={() => setActiveTab(item.key)}>
                        {item.icon} {item.label}
                        {item.badge > 0 && <span className="badge badge-amber" style={{ marginLeft: 'auto', padding: '2px 8px', fontSize: '10px' }}>{item.badge}</span>}
                    </div>
                ))}
                <div style={{ marginTop: 'auto', paddingTop: '24px' }}>
                    <div className="nav-item" onClick={() => { logout(); navigate('/'); }}>
                        <LogOut size={18} /> Sign Out
                    </div>
                </div>
            </aside>

            <main className="main-content">
                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <>
                        <div className="page-header">
                            <h1 className="page-title">Welcome, {user?.name?.split(' ')[0] || 'Host'}!</h1>
                            <p className="page-sub">Here's your parking empire at a glance</p>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                            <div className="stat-card amber">
                                <div className="stat-label">Today's Revenue</div>
                                <div className="stat-value" style={{ color: 'var(--amber)' }}>₹{analytics.daily?.total?.toFixed(0) || 0}</div>
                                <div className="stat-sub">{analytics.daily?.count || 0} sessions</div>
                            </div>
                            <div className="stat-card cyan">
                                <div className="stat-label">Weekly Revenue</div>
                                <div className="stat-value" style={{ color: 'var(--cyan)' }}>₹{analytics.weekly?.total?.toFixed(0) || 0}</div>
                                <div className="stat-sub">Last 7 days</div>
                            </div>
                            <div className="stat-card green">
                                <div className="stat-label">Active Sessions</div>
                                <div className="stat-value" style={{ color: 'var(--emerald)' }}>{active.length}</div>
                                <div className="stat-sub">Cars currently parked</div>
                            </div>
                            <div className="stat-card violet">
                                <div className="stat-label">Wallet Balance</div>
                                <div className="stat-value" style={{ color: 'var(--violet)' }}>₹{wallet.balance?.toFixed(0) || 0}</div>
                                <div className="stat-sub">After 10% commission</div>
                            </div>
                        </div>
                        {/* Monthly bar */}
                        <div className="card" style={{ marginBottom: '24px' }}>
                            <h3 style={{ fontFamily: 'var(--font-heading)', marginBottom: '20px' }}>Revenue Breakdown</h3>
                            <div className="analytics-bar">
                                {[
                                    { label: 'Today', val: analytics.daily?.total || 0, max: analytics.monthly?.total || 1, color: 'amber' },
                                    { label: 'This Week', val: analytics.weekly?.total || 0, max: analytics.monthly?.total || 1, color: 'cyan' },
                                    { label: 'This Month', val: analytics.monthly?.total || 0, max: analytics.monthly?.total || 1, color: 'green' },
                                ].map(b => (
                                    <div key={b.label} className="bar-item">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>{b.label}</span>
                                            <span style={{ fontWeight: 700 }}>₹{b.val.toFixed(0)}</span>
                                        </div>
                                        <div className="bar-track">
                                            <div className={`bar-fill ${b.color}`} style={{ width: `${Math.min(100, (b.val / b.max) * 100)}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {/* Pending bookings quick list */}
                        {pending.length > 0 && (
                            <div className="card">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                    <h3 style={{ fontFamily: 'var(--font-heading)' }}>Pending Requests <span className="badge badge-amber" style={{ marginLeft: '8px' }}>{pending.length}</span></h3>
                                </div>
                                {pending.slice(0, 3).map(b => (
                                    <div key={b._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)', gap: '12px' }}>
                                        <div>
                                            <div style={{ fontWeight: 600 }}>{b.userId?.name || 'Unknown'}</div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{b.parkingLotId?.name} · {b.estimatedHours}h · ₹{b.estimatedCost}</div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button className="btn btn-success btn-sm" onClick={() => handleAccept(b._id)}><CheckCircle size={14} /></button>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleDecline(b._id)}><XCircle size={14} /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* Bookings Tab */}
                {activeTab === 'bookings' && (
                    <>
                        <div className="page-header">
                            <h1 className="page-title">Booking Management</h1>
                            <p className="page-sub">Accept, decline, and manage active sessions</p>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {bookings.map(b => (
                                <div key={b._id} className="booking-card">
                                    <div className="booking-card-header">
                                        <div>
                                            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700 }}>{b.userId?.name || 'Parker'} · {b.vehicle?.licensePlate}</div>
                                            <div className="booking-id">{b.bookingId?.slice(0, 16)}...</div>
                                        </div>
                                        <span className={`badge badge-${getStatusColor(b.status)}`}>{b.status}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                        <span><MapPin size={12} style={{ display: 'inline', marginRight: '3px' }} />{b.parkingLotId?.name}</span>
                                        <span><Clock size={12} style={{ display: 'inline', marginRight: '3px' }} />{b.estimatedHours}h</span>
                                        <span style={{ color: 'var(--amber)', fontWeight: 700 }}>₹{b.estimatedCost}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                        {b.status === 'pending' && (
                                            <>
                                                <button className="btn btn-success btn-sm" onClick={() => handleAccept(b._id)}><CheckCircle size={14} /> Accept</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDecline(b._id)}><XCircle size={14} /> Decline</button>
                                            </>
                                        )}
                                        {b.status === 'accepted' && (
                                            <button className="btn btn-primary btn-sm" onClick={() => setCheckInModal(b._id)}><QrCode size={14} /> Verify QR / Check In</button>
                                        )}
                                        {b.status === 'active' && (
                                            <button className="btn btn-amber btn-sm" onClick={() => handleCheckOut(b._id)}><AlertCircle size={14} /> End Session</button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {bookings.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                                    <Bookmark size={40} style={{ opacity: 0.3, marginBottom: '16px' }} />
                                    <p>No bookings yet. Your lot is waiting!</p>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Lots Tab */}
                {activeTab === 'lots' && (
                    <>
                        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <h1 className="page-title">My Parking Lots</h1>
                                <p className="page-sub">Manage your listed spaces</p>
                            </div>
                            <button className="btn btn-amber btn-sm" onClick={() => setAddLotModal(true)}><Plus size={14} /> Add Lot</button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
                            {lots.map(lot => (
                                <div key={lot._id} className="card">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '15px' }}>{lot.name}</div>
                                        <span className={`badge ${lot.isActive ? 'badge-green' : 'badge-red'}`}>{lot.isActive ? 'Active' : 'Inactive'}</span>
                                    </div>
                                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}><MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />{lot.address}</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', fontSize: '12px' }}>
                                        <div style={{ background: 'var(--bg-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                                            <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Total</div>
                                            <div style={{ fontWeight: 700 }}>{lot.totalSlots}</div>
                                        </div>
                                        <div style={{ background: 'var(--bg-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                                            <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Free</div>
                                            <div style={{ fontWeight: 700, color: 'var(--emerald)' }}>{lot.availableSlots}</div>
                                        </div>
                                        <div style={{ background: 'var(--bg-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                                            <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Rate</div>
                                            <div style={{ fontWeight: 700, color: 'var(--amber)' }}>₹{lot.pricePerHour}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {lots.length === 0 && (
                                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                                    <MapPin size={40} style={{ opacity: 0.3, marginBottom: '16px' }} />
                                    <p>No lots listed yet.</p>
                                    <button className="btn btn-amber btn-sm" style={{ display: 'inline-flex', marginTop: '16px' }} onClick={() => setAddLotModal(true)}>Add Your First Lot</button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Wallet Tab */}
                {activeTab === 'wallet' && (
                    <>
                        <div className="page-header">
                            <h1 className="page-title">Wallet & Earnings</h1>
                            <p className="page-sub">After 10% platform commission</p>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                            <div className="stat-card violet" style={{ gridColumn: '1 / -1' }}>
                                <div className="stat-label">Available Balance</div>
                                <div className="stat-value" style={{ color: 'var(--violet)', fontSize: '40px' }}>₹{wallet.balance?.toFixed(2) || '0.00'}</div>
                                <div className="stat-sub">Payout available (coming soon)</div>
                            </div>
                        </div>
                        <div className="card">
                            <h3 style={{ fontFamily: 'var(--font-heading)', marginBottom: '20px' }}>Transaction Ledger</h3>
                            {wallet.transactions?.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px', padding: '8px 0', borderBottom: '1px solid var(--border-default)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                        <span>Booking</span><span>Total</span><span>Commission</span><span>Your Share</span>
                                    </div>
                                    {wallet.transactions.map(t => (
                                        <div key={t._id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px', padding: '14px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px', alignItems: 'center' }}>
                                            <span style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}>{t.transactionId?.slice(0, 12)}...</span>
                                            <span style={{ fontWeight: 600 }}>₹{t.totalAmount}</span>
                                            <span style={{ color: 'var(--rose)' }}>-₹{t.commissionAmount}</span>
                                            <span style={{ color: 'var(--emerald)', fontWeight: 700 }}>₹{t.ownerAmount}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                    <Wallet size={40} style={{ opacity: 0.3, marginBottom: '16px' }} />
                                    <p>No completed transactions yet.</p>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </main>

            {/* Check-In Modal */}
            {checkInModal && (
                <div className="modal-overlay" onClick={() => setCheckInModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setCheckInModal(null)}><X size={16} /></button>
                        <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Verify QR Token</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Scan or paste the parker's token to check them in</p>
                        <div className="input-wrap" style={{ marginBottom: '20px' }}>
                            <label className="input-label">Token / QR Code Value</label>
                            <input className="input" type="text" placeholder="Paste token from parker's QR..." value={token} onChange={e => setToken(e.target.value)} style={{ fontFamily: 'monospace', fontSize: '12px' }} />
                        </div>
                        <button className="btn btn-primary btn-full" onClick={handleCheckIn}><CheckCircle size={16} /> Verify & Check In</button>
                    </div>
                </div>
            )}

            {/* Add Lot Modal */}
            {addLotModal && (
                <div className="modal-overlay" onClick={() => setAddLotModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '560px' }}>
                        <button className="modal-close" onClick={() => setAddLotModal(false)}><X size={16} /></button>
                        <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '24px' }}>List a Parking Lot</h2>
                        <div className="form-section">
                            <div className="input-wrap"><label className="input-label">Lot Name</label><input className="input" placeholder="City Mall Parking" value={lotForm.name} onChange={e => setLotForm(f => ({ ...f, name: e.target.value }))} /></div>
                            <div className="input-wrap"><label className="input-label">Address</label><input className="input" placeholder="123, MG Road, Mumbai" value={lotForm.address} onChange={e => setLotForm(f => ({ ...f, address: e.target.value }))} /></div>
                            <div className="form-row">
                                <div className="input-wrap"><label className="input-label">Longitude</label><input className="input" type="number" value={lotForm.lng} onChange={e => setLotForm(f => ({ ...f, lng: e.target.value }))} /></div>
                                <div className="input-wrap"><label className="input-label">Latitude</label><input className="input" type="number" value={lotForm.lat} onChange={e => setLotForm(f => ({ ...f, lat: e.target.value }))} /></div>
                            </div>
                            <div className="form-row">
                                <div className="input-wrap"><label className="input-label">Total Slots</label><input className="input" type="number" value={lotForm.totalSlots} onChange={e => setLotForm(f => ({ ...f, totalSlots: e.target.value }))} /></div>
                                <div className="input-wrap"><label className="input-label">₹ per Hour</label><input className="input" type="number" value={lotForm.pricePerHour} onChange={e => setLotForm(f => ({ ...f, pricePerHour: e.target.value }))} /></div>
                            </div>
                            <div className="input-wrap"><label className="input-label">Amenities (comma-separated)</label><input className="input" placeholder="CCTV, EV Charging, 24/7" value={lotForm.amenities} onChange={e => setLotForm(f => ({ ...f, amenities: e.target.value }))} /></div>
                            <button className="btn btn-amber btn-full btn-lg" onClick={handleAddLot}>List Parking Lot</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OwnerDashboard;
