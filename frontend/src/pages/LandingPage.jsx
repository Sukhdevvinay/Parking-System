import { Link } from 'react-router-dom';
import { MapPin, Shield, Zap, Car, ChevronRight, Star, Users, Clock } from 'lucide-react';

const LandingPage = () => {
    return (
        <div className="page">
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-inner">
                    <Link to="/" className="logo">
                        <div className="logo-icon">P</div>
                        Park<span>Ease</span>
                    </Link>
                    <div className="nav-links">
                        <Link to="/auth" className="btn btn-ghost btn-sm">Sign In</Link>
                        <Link to="/auth" className="btn btn-primary btn-sm">Get Started <ChevronRight size={14} /></Link>
                    </div>
                </div>
            </nav>

            {/* Hero */}
            <section className="hero grid-bg" style={{ padding: '64px 24px 96px' }}>
                <div className="hero-orb hero-orb-1" />
                <div className="hero-orb hero-orb-2" />
                <div className="hero-orb hero-orb-3" />
                <div className="container hero-content">
                    <div className="hero-eyebrow">
                        <span className="dot dot-green" />
                        Real-time Parking Availability
                    </div>
                    <h1 className="hero-title display">
                        Park Smarter,<br />
                        <span className="glow-text">Not Harder.</span>
                    </h1>
                    <p className="hero-sub">
                        Connect with verified parking hosts in seconds. Book a spot, navigate straight there, and check in with a QR code — all from one app.
                    </p>
                    <div className="hero-cta">
                        <Link to="/auth" className="btn btn-primary btn-lg">
                            Find Parking Now <MapPin size={18} />
                        </Link>
                        <Link to="/auth" className="btn btn-outline btn-lg">
                            List Your Space
                        </Link>
                    </div>
                </div>
            </section>

            {/* Stats Strip */}
            <section style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0', padding: '40px 24px' }}>
                    {[
                        { val: '12k+', label: 'Parking Spots', icon: <MapPin size={20} /> },
                        { val: '98%', label: 'Success Rate', icon: <Star size={20} /> },
                        { val: '2 min', label: 'Avg Booking Time', icon: <Clock size={20} /> },
                    ].map((s, i) => (
                        <div key={i} style={{ textAlign: 'center', padding: '16px', borderRight: i < 2 ? '1px solid var(--border-subtle)' : 'none' }}>
                            <div style={{ color: 'var(--cyan)', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}>{s.icon}</div>
                            <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, marginBottom: '4px' }}>{s.val}</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{s.label}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Features */}
            <section style={{ padding: '80px 24px' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: '56px' }}>
                        <div className="hero-eyebrow" style={{ display: 'inline-flex', marginBottom: '16px' }}>Features</div>
                        <h2 className="display" style={{ fontSize: '36px', marginBottom: '12px' }}>Built for the real world</h2>
                        <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto' }}>Two sides, one platform. Whether you're hunting for a spot or monetizing your driveway.</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                        {[
                            { icon: <MapPin size={24} />, title: 'Live Map Search', desc: 'Real-time slot availability on an interactive map. No stale data, ever.', color: 'var(--cyan)', glow: 'var(--cyan-glow)' },
                            { icon: <Zap size={24} />, title: 'Instant Booking', desc: 'Request → Accept → QR Check-in in under 60 seconds. Atomic concurrency protection.', color: 'var(--amber)', glow: 'var(--amber-glow)' },
                            { icon: <Shield size={24} />, title: 'Secure Payments', desc: 'Razorpay-powered with automatic 90/10 wallet split. UUID-tracked transactions.', color: 'var(--emerald)', glow: 'var(--emerald-glow)' },
                            { icon: <Users size={24} />, title: 'Host Dashboard', desc: 'Real-time notifications, analytics, and a wallet ledger for every rupee earned.', color: 'var(--violet)', glow: 'var(--violet-glow)' },
                            { icon: <Car size={24} />, title: 'Multi-Vehicle', desc: 'Save Car & Bike profiles with license plates for one-tap bookings.', color: 'var(--rose)', glow: 'var(--rose-glow)' },
                            { icon: <Clock size={24} />, title: 'Dynamic Pricing', desc: 'Hosts set per-hour rates. Actual cost calculated precisely on checkout.', color: 'var(--cyan)', glow: 'var(--cyan-glow)' },
                        ].map((f, i) => (
                            <div key={i} className="card" style={{ background: 'var(--bg-card)' }}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: f.glow, border: `1px solid ${f.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: f.color, marginBottom: '16px' }}>
                                    {f.icon}
                                </div>
                                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>{f.title}</h3>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.7 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section style={{ padding: '80px 24px', background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)' }}>
                <div className="container" style={{ textAlign: 'center' }}>
                    <h2 className="display" style={{ fontSize: '40px', marginBottom: '16px' }}>
                        Ready to <span style={{ color: 'var(--cyan)' }}>ParkEase?</span>
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '16px' }}>Join thousands of parkers and hosts on India's smartest parking platform.</p>
                    <Link to="/auth" className="btn btn-primary btn-lg">Start for Free <ChevronRight size={18} /></Link>
                </div>
            </section>

            {/* Footer */}
            <footer style={{ padding: '32px 24px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                © 2026 ParkEase. Built with precision for India's parking problem.
            </footer>
        </div>
    );
};

export default LandingPage;
