// App.jsx — root router + layout wrapper.

import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import HostHeader from './components/HostHeader.jsx';
import HostDashboard from './pages/HostDashboard.jsx';
import QualityCheck from './pages/QualityCheck.jsx';
import NewListing from './pages/NewListing.jsx';
import Listings from './pages/Listings.jsx';
import Earnings from './pages/Earnings.jsx';
import Inbox from './pages/Inbox.jsx';
import Reviews from './pages/Reviews.jsx';
import HostLogin from './pages/HostLogin.jsx';

export default function App() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login';

  return (
    <>
      {!isAuthPage && <HostHeader />}
      <Routes>
        <Route path="/" element={<HostDashboard />} />
        <Route path="/listings" element={<Listings />} />
        <Route path="/earnings" element={<Earnings />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/quality-check" element={<QualityCheck />} />
        <Route path="/quality-check/:id" element={<QualityCheck />} />
        <Route path="/new-listing" element={<NewListing />} />
        <Route path="/login" element={<HostLogin />} />
        {/* Catch-all → home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
