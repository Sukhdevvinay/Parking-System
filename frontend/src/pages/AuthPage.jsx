import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Phone, ArrowRight, Shield, ChevronRight, Car, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../api/api';
import toast from 'react-hot-toast';

const AuthPage = () => {
    const [step, setStep] = useState('role'); // role → phone → otp → profile
    const [role, setRole] = useState('');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSendOtp = async () => {
        if (!phone || phone.length < 10) return toast.error('Enter a valid phone number');
        setLoading(true);
        try {
            const res = await API.post('/auth/send-otp', { phone, role });
            toast.success('OTP sent!');
            if (res.data.dev_otp) toast(`Dev OTP: ${res.data.dev_otp}`, { icon: '🔑', duration: 10000 });
            setStep('otp');
        } catch (e) { toast.error(e.response?.data?.message || 'Failed to send OTP'); }
        finally { setLoading(false); }
    };

    const handleVerifyOtp = async () => {
        if (!otp || otp.length !== 6) return toast.error('Enter the 6-digit OTP');
        setLoading(true);
        try {
            const res = await API.post('/auth/verify-otp', { phone, otp, role });
            login(res.data.token, res.data.user);
            if (!res.data.user.name) { setStep('profile'); }
            else { navigate(role === 'host' ? '/owner/dashboard' : '/dashboard'); }
        } catch (e) { toast.error(e.response?.data?.message || 'Invalid OTP'); }
        finally { setLoading(false); }
    };

    const handleCompleteProfile = async () => {
        if (!name) return toast.error('Name is required');
        setLoading(true);
        try {
            await API.put('/auth/profile', { name, email });
            toast.success('Welcome to ParkEase!');
            navigate(role === 'host' ? '/owner/dashboard' : '/dashboard');
        } catch (e) { toast.error('Failed to save profile'); }
        finally { setLoading(false); }
    };

    return (
        <div className="page grid-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px' }}>
            {/* Background orbs */}
            <div className="hero-orb hero-orb-1" />
            <div className="hero-orb hero-orb-2" />

            <div style={{ width: '100%', maxWidth: '440px', position: 'relative', zIndex: 1 }}>
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                        <div className="logo-icon">P</div>
                        <span className="logo" style={{ fontSize: '26px' }}>Park<span>Ease</span></span>
                    </Link>
                </div>

                <div className="card" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
                    {/* Steps */}
                    {step !== 'role' && (
                        <div className="steps" style={{ marginBottom: '28px' }}>
                            {['phone', 'otp', 'profile'].map((s, i) => (
                                <div key={s} className={`step ${step === s ? 'active' : ['otp', 'profile'].indexOf(step) > i ? 'done' : ''}`}>
                                    <div className="step-num">{i + 1}</div>
                                    <div className="step-label">{s === 'phone' ? 'Phone' : s === 'otp' ? 'Verify' : 'Profile'}</div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Step: Choose Role */}
                    {step === 'role' && (
                        <>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', marginBottom: '8px' }}>Welcome Back</h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: '28px', fontSize: '14px' }}>Who are you logging in as?</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                                <div
                                    onClick={() => { setRole('parker'); setStep('phone'); }}
                                    style={{
                                        padding: '20px', borderRadius: 'var(--radius-lg)', cursor: 'pointer',
                                        border: `1px solid ${role === 'parker' ? 'var(--cyan)' : 'var(--border-default)'}`,
                                        background: role === 'parker' ? 'var(--cyan-glow)' : 'var(--bg-elevated)',
                                        display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition)'
                                    }}
                                >
                                    <div style={{ width: '44px', height: '44px', background: 'linear-gradient(135deg, var(--cyan), #0066aa)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Car size={22} color="#fff" />
                                    </div>
                                    <div>
                                        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, marginBottom: '2px' }}>Parker</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Find & book parking spaces</div>
                                    </div>
                                    <ChevronRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-muted)' }} />
                                </div>
                                <div
                                    onClick={() => { setRole('host'); setStep('phone'); }}
                                    style={{
                                        padding: '20px', borderRadius: 'var(--radius-lg)', cursor: 'pointer',
                                        border: `1px solid ${role === 'host' ? 'var(--amber)' : 'var(--border-default)'}`,
                                        background: role === 'host' ? 'var(--amber-glow)' : 'var(--bg-elevated)',
                                        display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition)'
                                    }}
                                >
                                    <div style={{ width: '44px', height: '44px', background: 'linear-gradient(135deg, var(--amber), #cc6600)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Building2 size={22} color="#fff" />
                                    </div>
                                    <div>
                                        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, marginBottom: '2px' }}>Host</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>List & manage your parking space</div>
                                    </div>
                                    <ChevronRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-muted)' }} />
                                </div>
                            </div>
                        </>
                    )}

                    {/* Step: Phone */}
                    {step === 'phone' && (
                        <div className="form-section">
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '4px' }}>Enter your phone</h2>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>We'll send you a one-time password</p>
                            </div>
                            <div className="input-wrap">
                                <label className="input-label">Phone Number</label>
                                <div className="input-group">
                                    <Phone className="input-icon" />
                                    <input className="input" type="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && handleSendOtp()} />
                                </div>
                            </div>
                            <button className="btn btn-primary btn-full btn-lg" onClick={handleSendOtp} disabled={loading}>
                                {loading ? 'Sending...' : 'Send OTP'} <ArrowRight size={18} />
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => setStep('role')} style={{ alignSelf: 'center' }}>← Back</button>
                        </div>
                    )}

                    {/* Step: OTP */}
                    {step === 'otp' && (
                        <div className="form-section">
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '4px' }}>Verify OTP</h2>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Sent to <strong style={{ color: 'var(--cyan)' }}>+{phone}</strong></p>
                            </div>
                            <div className="input-wrap">
                                <label className="input-label">6-Digit Code</label>
                                <div className="input-group">
                                    <Shield className="input-icon" />
                                    <input className="input" type="text" maxLength={6} placeholder="● ● ● ● ● ●" value={otp} onChange={e => setOtp(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleVerifyOtp()} style={{ fontSize: '20px', letterSpacing: '0.3em', textAlign: 'center', paddingLeft: '16px' }} />
                                </div>
                            </div>
                            <button className="btn btn-primary btn-full btn-lg" onClick={handleVerifyOtp} disabled={loading}>
                                {loading ? 'Verifying...' : 'Verify & Continue'} <ArrowRight size={18} />
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => setStep('phone')} style={{ alignSelf: 'center' }}>Resend OTP</button>
                        </div>
                    )}

                    {/* Step: Profile */}
                    {step === 'profile' && (
                        <div className="form-section">
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '4px' }}>Complete your profile</h2>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Last step — just a few details</p>
                            </div>
                            <div className="input-wrap">
                                <label className="input-label">Full Name</label>
                                <input className="input" type="text" placeholder="Raj Sharma" value={name} onChange={e => setName(e.target.value)} />
                            </div>
                            <div className="input-wrap">
                                <label className="input-label">Email (optional)</label>
                                <input className="input" type="email" placeholder="raj@email.com" value={email} onChange={e => setEmail(e.target.value)} />
                            </div>
                            <button className="btn btn-primary btn-full btn-lg" onClick={handleCompleteProfile} disabled={loading}>
                                {loading ? 'Saving...' : 'Let\'s Go!'} <ArrowRight size={18} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
