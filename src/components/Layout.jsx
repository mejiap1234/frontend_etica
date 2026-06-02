import { Outlet, Link, useNavigate, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (!user) return <Outlet />;

    return (
        <div className="app-layout">
            <nav className="sidebar">
                <div className="sidebar-header">
                    <h2>📊 GestiónPro</h2>
                </div>
                <div className="sidebar-nav">
                    <NavLink to="/inventory" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="icon">📦</span> Inventario
                    </NavLink>
                    <NavLink to="/sales" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="icon">💰</span> Ventas
                    </NavLink>
                    <NavLink to="/reports" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="icon">📈</span> Reportes
                    </NavLink>
                </div>
                <button className="sidebar-logout" onClick={handleLogout}>
                    <span className="icon">🚪</span> Cerrar sesión
                </button>
            </nav>
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}