import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Toaster } from './components/ui/sonner';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SearchPage from './pages/SearchPage';
import ListingDetailsPage from './pages/ListingDetailsPage';
import DashboardPage from './pages/DashboardPage';
import CreateListingPage from './pages/CreateListingPage';
import WishlistPage from './pages/WishlistPage';
import SavedSearchesPage from './pages/SavedSearchesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import ProfileVerificationPage from './pages/ProfileVerificationPage';
import AdminVerificationsPage from './pages/admin/AdminVerificationsPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import NotFoundPage from './pages/NotFoundPage';

// [path, page, allowed roles (any logged-in user when omitted)]
const PROTECTED_ROUTES = [
  ['/dashboard', DashboardPage],
  ['/create-listing', CreateListingPage],
  ['/wishlist', WishlistPage, ['student']],
  ['/saved-searches', SavedSearchesPage, ['student']],
  ['/analytics', AnalyticsPage],
  ['/profile', ProfilePage],
  ['/profile/verification', ProfileVerificationPage, ['student', 'owner']],
  ['/admin/verifications', AdminVerificationsPage, ['admin']],
  ['/admin/analytics', AdminAnalyticsPage, ['admin']],
];

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/listing/:id" element={<ListingDetailsPage />} />

            {PROTECTED_ROUTES.map(([path, Page, roles]) => (
              <Route
                key={path}
                path={path}
                element={
                  <ProtectedRoute roles={roles}>
                    <Page />
                  </ProtectedRoute>
                }
              />
            ))}

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <Toaster />
        </div>
      </AppProvider>
    </BrowserRouter>
  );
}
