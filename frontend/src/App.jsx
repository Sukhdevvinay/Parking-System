import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import UserDashboard from './pages/UserDashboard';
import OwnerDashboard from './pages/OwnerDashboard';

const ProtectedRoute = ({ children, role }) => {
    const { user, loading } = useAuth();
    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-void)', flexDirection: 'column', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', background: 'linear-gradient(135deg, var(--cyan), var(--violet))', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '22px', color: 'white' }}>P</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Loading ParkEase...</div>
        </div>
    );
    if (!user) return <Navigate to="/auth" replace />;
    if (role && user.role !== role) return <Navigate to={user.role === 'host' ? '/owner/dashboard' : '/dashboard'} replace />;
    return children;
};

const AppRoutes = () => (
    <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={
            <ProtectedRoute role="parker">
                <UserDashboard />
            </ProtectedRoute>
        } />
        <Route path="/owner/dashboard" element={
            <ProtectedRoute role="host">
                <OwnerDashboard />
            </ProtectedRoute>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
);

function App() {
    return (
        <AuthProvider>
            <SocketProvider>
                <BrowserRouter>
                    <AppRoutes />
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            style: {
                                background: 'var(--bg-elevated)',
                                color: 'var(--text-primary)',
                                border: '1px solid var(--border-default)',
                                fontFamily: 'var(--font-heading)',
                                fontSize: '13px',
                                borderRadius: '12px',
                            },
                            success: { iconTheme: { primary: 'var(--emerald)', secondary: 'var(--bg-void)' } },
                            error: { iconTheme: { primary: 'var(--rose)', secondary: 'var(--bg-void)' } },
                        }}
                    />
                </BrowserRouter>
            </SocketProvider>
        </AuthProvider>
    );
}

export default App;
