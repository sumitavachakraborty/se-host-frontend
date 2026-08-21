// Gate for pages that need a real host session. Sends anyone else to /login
// rather than rendering a page full of 401s.

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';

export default function RequireHost({ children }) {
  const { checking, isSignedIn, isHost, user } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="app host-page" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div className="mono">Checking your session…</div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!isHost) {
    return (
      <div className="app host-page">
        <div className="host-empty">
          <h2>This area is for hosts</h2>
          <p>
            You&apos;re signed in as {user.name} ({user.role}). Switch to a host account to manage
            listings, earnings and messages.
          </p>
          <a
            href={import.meta.env.VITE_TRAVELLER_APP_URL || 'http://localhost:3000'}
            style={{ textDecoration: 'none' }}
          >
            <button className="btn-primary">Go to the traveller app</button>
          </a>
        </div>
      </div>
    );
  }

  return children;
}
