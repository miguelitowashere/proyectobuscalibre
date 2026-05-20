import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { notificationsService } from '../../services/notifications.service';

const navItems = [
  { to: '/dashboard', label: 'Dashboard',  icon: '📊', roles: ['Administrador', 'Vendedor'] },
  { to: '/inventory', label: 'Inventario', icon: '📚', roles: ['Administrador'] },
  { to: '/orders',    label: 'Pedidos',    icon: '📦', roles: ['Administrador', 'Vendedor', 'Cliente'] },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isCliente = user?.role === 'Cliente';

  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!isCliente) return;
    try {
      const res = await notificationsService.list();
      const items = res.items || [];
      setNotifications(items);
    } catch {
      // silencioso — no romper la UI si falla
    }
  }, [isCliente]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter(n => !n.leido).length;

  async function openNotifications() {
    setNotifOpen(true);
    if (unreadCount > 0) {
      try {
        await notificationsService.markRead();
        setNotifications(prev => prev.map(n => ({ ...n, leido: true })));
      } catch {
        // silencioso
      }
    }
  }

  const visibleItems = navItems.filter(item => item.roles.includes(user?.role));

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <NavLink to="/">BuscaLibro</NavLink>
        </div>
        <nav className="sidebar-nav">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
              <span className="sidebar-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-spacer" />

          {isCliente && (
            <button className="notif-btn" onClick={openNotifications} title="Notificaciones">
              📬
              {unreadCount > 0 && (
                <span className="notif-badge">{unreadCount}</span>
              )}
            </button>
          )}

          <div className="header-user">
            <span className="user-name">{user?.name || user?.email}</span>
            <span className="user-role">{user?.role}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout}>Cerrar sesión</button>
        </header>

        <main className="dashboard-content">
          {children}
        </main>
      </div>

      {notifOpen && (
        <div className="notif-overlay" onClick={() => setNotifOpen(false)}>
          <div className="notif-panel" onClick={e => e.stopPropagation()}>
            <div className="notif-header">
              <h3 className="notif-title">📬 Notificaciones</h3>
              <button className="notif-close" onClick={() => setNotifOpen(false)}>✕</button>
            </div>
            <div className="notif-body">
              {notifications.length === 0 ? (
                <p className="notif-empty">No tienes notificaciones</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className={`notif-item${n.leido ? ' notif-read' : ''}`}>
                    <p className="notif-item-icon">📦</p>
                    <div>
                      <p className="notif-item-title">
                        {n.leido ? 'Pedido enviado' : '¡Tu pedido está en camino!'}
                      </p>
                      <p className="notif-item-text">{n.mensaje}</p>
                      <p className="notif-item-date">
                        {new Date(n.created_at).toLocaleDateString('es-CO', {
                          day: '2-digit', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
