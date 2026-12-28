import { HashRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './lib/toast';
import { FavoritesProvider } from './lib/favorites';
import { AppShell } from './components/AppShell';
import { SetupScreen } from './components/SetupScreen';
import { isSupabaseConfigured } from './lib/config';
import MapPage from './pages/MapPage';
import ListingsPage from './pages/ListingsPage';
import DetailPage from './pages/DetailPage';
import SavedPage from './pages/SavedPage';
import AppointmentsPage from './pages/AppointmentsPage';
import AccountPage from './pages/AccountPage';
import AgentPage from './pages/AgentPage';
import AdminPage from './pages/AdminPage';
import NotFoundPage from './pages/NotFoundPage';
import LegalPage from './pages/LegalPage';

/**
 * HashRouter keeps every route working on any static host (including Vercel, GitHub Pages
 * and offline PWA installs) without server rewrites.
 */
export default function App() {
  // GURI is Supabase-only: without project keys there is no real data to show.
  if (!isSupabaseConfigured) return <SetupScreen />;
  return (
    <ToastProvider>
      <AuthProvider>
        <FavoritesProvider>
          <HashRouter>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<MapPage />} />
                <Route path="guryaha" element={<ListingsPage />} />
                <Route path="hanti/:id" element={<DetailPage />} />
                <Route path="kaydsan" element={<SavedPage />} />
                <Route path="ballamo" element={<AppointmentsPage />} />
                <Route path="akoon" element={<AccountPage />} />
                <Route path="akoon/reset" element={<AccountPage />} />
                <Route path="maamul" element={<AgentPage />} />
                <Route path="admin" element={<AdminPage />} />
                <Route path="shuruudaha" element={<LegalPage kind="shuruudaha" />} />
                <Route path="asturnaanta" element={<LegalPage kind="asturnaanta" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </HashRouter>
        </FavoritesProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
