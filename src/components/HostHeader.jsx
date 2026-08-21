// HostHeader — sticky top nav for the host app.
// Brand, nav tabs, host/traveller mode toggle, account menu, New listing.

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useAuth } from '../lib/AuthContext.jsx';
import { useConfigValue } from '../lib/ConfigContext.jsx';


export default function HostHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isSignedIn, logout } = useAuth();
  const navTabs = useConfigValue('host_nav', []);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onPointer(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const isActive = (to) => (to === '/' ? location.pathname === '/' : location.pathname.startsWith(to));

  function switchToTraveller() {
    window.location.href = import.meta.env.VITE_TRAVELLER_APP_URL || 'http://localhost:3000';
  }

  const initial = (user?.name || '?').trim().charAt(0).toUpperCase();

  return (
    <header className="host-header">
      <Link to="/" style={{ textDecoration: 'none', flexShrink: 0 }}>
        <span className="host-header-brand">stay and eat · host</span>
      </Link>

      <nav className="host-header-nav">
        {navTabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            className={`host-header-tab${isActive(tab.to) ? ' active' : ''}`}
            aria-current={isActive(tab.to) ? 'page' : undefined}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <div className="host-header-right">
        <div className="mode-toggle">
          <button className="mode-toggle-btn" onClick={switchToTraveller}>Traveller</button>
          <button className="mode-toggle-btn active">Host</button>
        </div>

        <Link to="/new-listing" style={{ textDecoration: 'none' }}>
          <button className="btn-primary host-new-listing-btn" style={{ padding: '10px 16px', fontSize: 13 }}>
            <Icon.Plus size={14} />
            <span className="host-new-listing-label">New listing</span>
          </button>
        </Link>

        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            className="host-avatar-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={isSignedIn ? `Account menu for ${user.name}` : 'Sign in'}
          >
            {isSignedIn ? initial : <Icon.User size={16} />}
          </button>

          {menuOpen && (
            <div className="host-menu" role="menu">
              {isSignedIn ? (
                <>
                  <div className="host-menu-identity">
                    <div className="host-menu-name">{user.name}</div>
                    <div className="host-menu-email">{user.email}</div>
                    <span className="status live" style={{ marginTop: 8 }}>{user.role}</span>
                  </div>
                  {navTabs.map((tab) => (
                    <button
                      key={tab.to}
                      role="menuitem"
                      className="host-menu-item"
                      onClick={() => { setMenuOpen(false); navigate(tab.to); }}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <div className="host-menu-rule" />
                  <button role="menuitem" className="host-menu-item" onClick={switchToTraveller}>
                    Switch to travelling
                  </button>
                  <button
                    role="menuitem"
                    className="host-menu-item danger"
                    onClick={() => { logout(); setMenuOpen(false); navigate('/login'); }}
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <button role="menuitem" className="host-menu-item strong" onClick={() => { setMenuOpen(false); navigate('/login'); }}>
                    Sign in
                  </button>
                  <button role="menuitem" className="host-menu-item" onClick={switchToTraveller}>
                    Go to traveller app
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
