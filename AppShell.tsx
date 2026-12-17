import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { filterEnabledModules, featureFlags, platformModules } from '../modules';
import { NotificationBell } from '../components/NotificationBell';

export function AppShell() {
  const enabledModules = filterEnabledModules(platformModules, featureFlags);
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout();
      navigate('/communities', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to sign out.');
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <NavLink className="brand" to="/communities" aria-label="Common Ground home">
            <span className="brand-mark" aria-hidden="true">cg</span>
            <span className="brand-name">common<span>ground</span></span>
          </NavLink>

          <nav className="primary-nav" aria-label="Main navigation">
            <NavLink to="/communities" className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>Communities</NavLink>
            {enabledModules.map((module) => (
              <NavLink key={module.id} to={module.path} className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
                {module.name}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <NotificationBell />
            {isLoading ? (
              <span className="header-loading">Restoring session…</span>
            ) : user ? (
              <>
                <NavLink className="header-user" to="/profile" title="Open your profile">
                  <span className="header-user__avatar">{(user.profile.displayName || user.email).slice(0, 1).toUpperCase()}</span>
                  <span className="header-user__name">{user.profile.displayName || user.email}</span>
                </NavLink>
                <button className="button button-header-quiet" type="button" onClick={handleLogout}>Sign out</button>
              </>
            ) : (
              <>
                <NavLink className="header-signin" to="/login">Sign in</NavLink>
                <NavLink className="button button-primary header-register" to="/register">Create account</NavLink>
              </>
            )}
          </div>
        </div>
      </header>

      {logoutError && <div className="header-error" role="alert">{logoutError}</div>}
      <main className="main-content"><Outlet /></main>
      <footer className="app-footer">
        <span>© {new Date().getFullYear()} Common Ground</span>
        <span>Built for people and communities.</span>
      </footer>
    </div>
  );
}
