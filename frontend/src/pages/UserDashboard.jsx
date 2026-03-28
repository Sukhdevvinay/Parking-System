import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapPin, Search, Filter, Car, Bike, LogOut, User, Bookmark, Plus, X, Clock, Navigation } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import API from '../api/api';
import toast from 'react-hot-toast';

const UserDashboard = () => {
    const { user, logout } = useAuth();
    const { on, off, watchLot, unwatchLot } = useSocket();
    const navigate = useNavigate();

    const [lots, setLots] = useState([]);
    const [loading, setLoading] = useState(false);
    const [bookings, setBookings] = useState([]);
    const [activeTab, setActiveTab] = useState('explore');
    const [selectedLot, setSelectedLot] = useState(null);
    const [bookingModal, setBookingModal] = useState(false);
    const [hours, setHours] = useState(1);
    const [booking, setBooking] = useState(false);
    const [qrData, setQrData] = useState(null);
    const [addVehicleModal, setAddVehicleModal] = useState(false);
    const [vehicleType, setVehicleType] = useState('Car');
    const [plate, setPlate] = useState('');
    const [userLocation, setUserLocation] = useState({ lat: 28.6139, lng: 77.2090 }); // fallback Delhi

    useEffect(() => {
        navigator.geolocation?.getCurrentPosition(
            p => setUserLocation({ lat: p.coords.latitude, lng: p.coords.longitude }),
            () => { }
        );
    }, []);

    const fetchNearby = useCallback(async () => {
        setLoading(true);
        try {
            const res = await API.get(`/parking/nearby?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=10000`);
            setLots(res.data);
        } catch { toast.error('Failed to load nearby parking'); }
        finally { setLoading(false); }
    }, [userLocation]);

    const fetchBookings = useCallback(async () => {
        try {
            const res = await API.get('/bookings/my');
            setBookings(res.data);
        } catch { }
    }, []);

    useEffect(() => {
        fetchNearby();
        fetchBookings();
    }, [fetchNearby, fetchBookings]);

    // Real-time slot updates
    useEffect(() => {
        const handler = ({ lotId, availableSlots }) => {
            setLots(prev => prev.map(l => l._id === lotId ? { ...l, availableSlots } : l));
        };
        on('slot:updated', handler);
        on('booking:accepted', (data) => {
            toast.success('Booking accepted! Get your QR code.');
            fetchBookings();
        });
        on('booking:completed', (data) => {
            toast(`Session ended. Cost: ₹${data.actualCost}`, { icon: '🏁', duration: 8000 });
            fetchBookings();
        });
        return () => { off('slot:updated', handler); };
    }, [on, off, fetchBookings]);

    const handleSelectLot = (lot) => {
        setSelectedLot(lot);
        setBookingModal(true);
        watchLot(lot._id);
    };

    const handleBook = async () => {
        if (!user?.vehicles?.length) return toast.error('Add a vehicle first');
        setBooking(true);
        try {
            await API.post('/bookings', {
                parkingLotId: selectedLot._id,
                vehicleId: user.vehicles.find(v => v.isPrimary)?._id || user.vehicles[0]._id,
                estimatedHours: hours
            });
            toast.success('Booking request sent!');
            setBookingModal(false);
            setActiveTab('bookings');
            fetchBookings();
        } catch (e) { toast.error(e.response?.data?.message || 'Booking failed'); }
        finally { setBooking(false); }
    };

    const handleGetQR = async (bookingId) => {
        try {
            const res = await API.get(`/bookings/${bookingId}/qr`);
            setQrData(res.data);
        } catch { toast.error('Failed to get QR'); }
    };

    const handleAddVehicle = async () => {
        if (!plate) return toast.error('Enter license plate');
        try {
            await API.post('/user/vehicles', { type: vehicleType, licensePlate: plate, isPrimary: user.vehicles?.length === 0 });
            toast.success('Vehicle added!');
            setAddVehicleModal(false);
        } catch { toast.error('Failed to add vehicle'); }
    };

    const getStatusColor = (status) => {
        if (status === 'pending') return 'amber';
        if (status === 'accepted') return 'cyan';
        if (status === 'active') return 'green';
        if (status === 'completed') return 'violet';
        return 'red';
    };

    return (
        <div className="dash-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div style={{ marginBottom: '24px', padding: '0 4px' }}>
                    <Link to="/" className="logo">
                        <div className="logo-icon">P</div>
                        Park<span>Ease</span>
                    </Link>
                </div>
                <div className="sidebar-label">Menu</div>
                {[
                    { key: 'explore', label: 'Explore Parking', icon: <MapPin size={18} /> },
                    { key: 'bookings', label: 'My Bookings', icon: <Bookmark size={18} /> },
                    { key: 'vehicles', label: 'My Vehicles', icon: <Car size={18} /> },
                    { key: 'profile', label: 'Profile', icon: <User size={18} /> },
                ].map(item => (
                    <div key={item.key} className={`nav-item ${activeTab === item.key ? 'active' : ''}`} onClick={() => setActiveTab(item.key)}>
                        {item.icon} {item.label}
                    </div>
                ))}
                <div style={{ marginTop: 'auto', paddingTop: '24px' }}>
                    <div className="nav-item" onClick={() => { logout(); navigate('/'); }}>
                        <LogOut size={18} /> Sign Out
                    </div>
                </div>
            </aside>

            {/* Main */}
            <main className="main-content">
                {/* Explore Tab */}
                {activeTab === 'explore' && (
                    <>
                        <div className="page-header">
                            <h1 className="page-title">Find Parking</h1>
                            <p className="page-sub">Showing {lots.length} spots near you</p>
                        </div>
                        {loading ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                                {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="skeleton" style={{ height: '160px', borderRadius: 'var(--radius-lg)' }} />)}
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
                                {lots.map(lot => (
                                    <div key={lot._id} className="slot-card" onClick={() => handleSelectLot(lot)}>
                                        <div className="slot-card-header">
                                            <div className="slot-name">{lot.name}</div>
                                            <span className={`badge badge-${lot.availableSlots > 5 ? 'green' : lot.availableSlots > 0 ? 'amber' : 'red'}`}>
                                                {lot.availableSlots} left
                                            </span>
                                        </div>
                                        <div className="slot-address"><MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />{lot.address}</div>
                                        {lot.amenities?.length > 0 && (
                                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
                                                {lot.amenities.slice(0, 3).map(a => <span key={a} className="badge badge-violet" style={{ fontSize: '10px' }}>{a}</span>)}
                                            </div>
                                        )}
                                        <div className="slot-footer">
                                            <div className="slot-price">₹{lot.pricePerHour}<span>/hr</span></div>
                                            <div style={{ fontSize: '12px', color: 'var(--cyan)', fontWeight: 600 }}>
                                                <Navigation size={12} style={{ display: 'inline', marginRight: '3px' }} />
                                                {lot.distanceMeters ? `${(lot.distanceMeters / 1000).toFixed(1)} km` : 'Nearby'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {lots.length === 0 && (
                                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
                                        <MapPin size={40} style={{ marginBottom: '16px', opacity: 0.3 }} />
                                        <p>No parking spots found nearby. Try expanding radius.</p>
                                        <button className="btn btn-ghost btn-sm" style={{ marginTop: '16px' }} onClick={fetchNearby}>Refresh</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}

                {/* Bookings Tab */}
                {activeTab === 'bookings' && (
                    <>
                        <div className="page-header">
                            <h1 className="page-title">My Bookings</h1>
                            <p className="page-sub">Track your parking sessions</p>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {bookings.map(b => (
                                <div key={b._id} className="booking-card">
                                    <div className="booking-card-header">
                                        <div>
                                            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '15px' }}>{b.parkingLotId?.name || 'Parking Lot'}</div>
                                            <div className="booking-id">{b.bookingId?.slice(0, 16)}...</div>
                                        </div>
                                        <span className={`badge badge-${getStatusColor(b.status)}`}>{b.status}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                        <span><Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />{b.estimatedHours}h est.</span>
                                        <span style={{ color: 'var(--amber)', fontWeight: 700 }}>₹{b.estimatedCost}</span>
                                        <span>{b.vehicle?.licensePlate}</span>
                                    </div>
                                    {b.status === 'accepted' && (
                                        <button className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => handleGetQR(b._id)}>
                                            View QR Code
                                        </button>
                                    )}
                                </div>
                            ))}
                            {bookings.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                                    <Bookmark size={40} style={{ opacity: 0.3, marginBottom: '16px' }} />
                                    <p>No bookings yet. Explore nearby parking!</p>
                                    <button className="btn btn-primary btn-sm" style={{ display: 'inline-flex', marginTop: '16px' }} onClick={() => setActiveTab('explore')}>Find Parking</button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Vehicles Tab */}
                {activeTab === 'vehicles' && (
                    <>
                        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <h1 className="page-title">My Vehicles</h1>
                                <p className="page-sub">Manage your registered vehicles</p>
                            </div>
                            <button className="btn btn-primary btn-sm" onClick={() => setAddVehicleModal(true)}><Plus size={14} /> Add Vehicle</button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
                            {user?.vehicles?.map(v => (
                                <div key={v._id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <div style={{ width: '48px', height: '48px', background: v.type === 'Car' ? 'var(--cyan-glow)' : 'var(--amber-glow)', border: `1px solid ${v.type === 'Car' ? 'var(--border-cyan)' : 'var(--border-amber)'}`, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: v.type === 'Car' ? 'var(--cyan)' : 'var(--amber)' }}>
                                        {v.type === 'Car' ? <Car size={22} /> : <Bike size={22} />}
                                    </div>
                                    <div>
                                        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700 }}>{v.licensePlate}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{v.type} {v.isPrimary && <span style={{ color: 'var(--cyan)' }}>· Primary</span>}</div>
                                    </div>
                                </div>
                            ))}
                            {!user?.vehicles?.length && (
                                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                                    <Car size={40} style={{ opacity: 0.3, marginBottom: '16px' }} />
                                    <p>No vehicles yet.</p>
                                    <button className="btn btn-primary btn-sm" style={{ display: 'inline-flex', marginTop: '16px' }} onClick={() => setAddVehicleModal(true)}>Add Vehicle</button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Profile Tab */}
                {activeTab === 'profile' && (
                    <>
                        <div className="page-header">
                            <h1 className="page-title">Profile</h1>
                            <p className="page-sub">Your ParkEase account</p>
                        </div>
                        <div className="card" style={{ maxWidth: '480px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                                <div style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, var(--cyan), var(--violet))', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, color: 'white' }}>
                                    {user?.name?.[0] || 'P'}
                                </div>
                                <div>
                                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700 }}>{user?.name || 'Parker'}</div>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{user?.phone}</div>
                                    <span className="badge badge-cyan" style={{ marginTop: '6px' }}>Parker</span>
                                </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {[
                                    { label: 'Phone', val: user?.phone },
                                    { label: 'Email', val: user?.email || '—' },
                                    { label: 'Vehicles', val: user?.vehicles?.length || 0 },
                                    { label: 'Wallet', val: `₹${user?.walletBalance || 0}` },
                                ].map(r => (
                                    <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                                        <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{r.label}</span>
                                        <span style={{ fontWeight: 600, fontSize: '13px' }}>{r.val}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </main>

            {/* Booking Modal */}
            {bookingModal && selectedLot && (
                <div className="modal-overlay" onClick={() => setBookingModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => { setBookingModal(false); unwatchLot(selectedLot._id); }}><X size={16} /></button>
                        <div style={{ marginBottom: '24px' }}>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '4px' }}>{selectedLot.name}</h2>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}><MapPin size={12} style={{ display: 'inline' }} /> {selectedLot.address}</p>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                            <div className="stat-card cyan">
                                <div className="stat-label">Price/Hour</div>
                                <div className="stat-value" style={{ color: 'var(--amber)' }}>₹{selectedLot.pricePerHour}</div>
                            </div>
                            <div className="stat-card amber">
                                <div className="stat-label">Available</div>
                                <div className="stat-value" style={{ color: 'var(--emerald)' }}>{selectedLot.availableSlots}</div>
                            </div>
                        </div>
                        <div className="input-wrap" style={{ marginBottom: '20px' }}>
                            <label className="input-label">Duration (hours)</label>
                            <input className="input" type="number" min={1} max={24} value={hours} onChange={e => setHours(Number(e.target.value))} />
                        </div>
                        <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Estimated Total</span>
                            <span style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, color: 'var(--amber)' }}>₹{selectedLot.pricePerHour * hours}</span>
                        </div>
                        <button className="btn btn-primary btn-full btn-lg" onClick={handleBook} disabled={booking || selectedLot.availableSlots === 0}>
                            {booking ? 'Sending Request...' : selectedLot.availableSlots === 0 ? 'No Slots' : 'Request Booking'}
                        </button>
                    </div>
                </div>
            )}

            {/* QR Modal */}
            {qrData && (
                <div className="modal-overlay" onClick={() => setQrData(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                        <button className="modal-close" onClick={() => setQrData(null)}><X size={16} /></button>
                        <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Your Check-In QR</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Show this to the parking host</p>
                        <div className="qr-container">
                            <img src={qrData.qr} alt="QR Code" />
                            <div className="qr-token">{qrData.token}</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Vehicle Modal */}
            {addVehicleModal && (
                <div className="modal-overlay" onClick={() => setAddVehicleModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setAddVehicleModal(false)}><X size={16} /></button>
                        <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '24px' }}>Add Vehicle</h2>
                        <div className="form-section">
                            <div style={{ display: 'flex', gap: '12px' }}>
                                {['Car', 'Bike'].map(t => (
                                    <div key={t} onClick={() => setVehicleType(t)} style={{ flex: 1, padding: '16px', borderRadius: 'var(--radius-md)', border: `1px solid ${vehicleType === t ? 'var(--cyan)' : 'var(--border-default)'}`, background: vehicleType === t ? 'var(--cyan-glow)' : 'var(--bg-elevated)', cursor: 'pointer', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', transition: 'var(--transition)', color: vehicleType === t ? 'var(--cyan)' : 'var(--text-secondary)' }}>
                                        {t === 'Car' ? <Car size={24} /> : <Bike size={24} />}
                                        <span style={{ fontWeight: 600, fontSize: '13px' }}>{t}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="input-wrap">
                                <label className="input-label">License Plate</label>
                                <input className="input" type="text" placeholder="MH 01 AB 1234" value={plate} onChange={e => setPlate(e.target.value.toUpperCase())} />
                            </div>
                            <button className="btn btn-primary btn-full" onClick={handleAddVehicle}>Add Vehicle</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserDashboard;
