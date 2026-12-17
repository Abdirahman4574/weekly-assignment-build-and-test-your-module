import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './core/layout/AppShell';
import { CommunitiesPage } from './core/pages/CommunitiesPage';
import { CommunityPage } from './core/pages/CommunityPage';
import { LoginPage } from './core/pages/LoginPage';
import { RegisterPage } from './core/pages/RegisterPage';
import { ProfilePage } from './core/pages/ProfilePage';
import { NotFoundPage } from './core/pages/NotFoundPage';
import { RequireAuth } from './core/routing/RequireAuth';
import { featureFlags } from './core/modules';
import { EventsPage } from './modules/events/EventsPage';
import { EventPage } from './modules/events/EventPage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/communities" replace />} />
        <Route path="communities" element={<CommunitiesPage />} />
        <Route path="communities/:id" element={<CommunityPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
        {featureFlags.events && <Route path="events" element={<EventsPage />} />}
        {featureFlags.events && <Route path="events/:id" element={<EventPage />} />}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
