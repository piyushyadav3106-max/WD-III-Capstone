import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import BooksPage from './pages/BooksPage.jsx';
import BookDetailsPage from './pages/BookDetailsPage.jsx';
import BookFormPage from './pages/BookFormPage.jsx';
import LoansPage from './pages/LoansPage.jsx';
import MembersPage from './pages/MembersPage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ActivityPage from './pages/ActivityPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import UnauthorizedPage from './pages/UnauthorizedPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

const STAFF = ['admin', 'librarian'];

function Guarded({ roles, children }) {
  return <ProtectedRoute roles={roles}>{children}</ProtectedRoute>;
}

function PublicOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/app/dashboard" replace /> : children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
              <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />

              <Route path="/app" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="books" element={<BooksPage />} />
                <Route path="books/new" element={<Guarded roles={STAFF}><BookFormPage /></Guarded>} />
                <Route path="books/:id" element={<BookDetailsPage />} />
                <Route path="books/:id/edit" element={<Guarded roles={STAFF}><BookFormPage /></Guarded>} />
                <Route path="loans" element={<LoansPage />} />
                <Route path="members" element={<Guarded roles={STAFF}><MembersPage /></Guarded>} />
                <Route path="categories" element={<Guarded roles={STAFF}><CategoriesPage /></Guarded>} />
                <Route path="activity" element={<Guarded roles={STAFF}><ActivityPage /></Guarded>} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="unauthorized" element={<UnauthorizedPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
