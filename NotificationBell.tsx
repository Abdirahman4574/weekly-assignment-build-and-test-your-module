import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

interface NotificationItem {
  _id?: string;
  id?: string;
  type: string;
  title: string;
  message: string;
  linkUrl?: string;
  readAt?: string | null;
  createdAt?: string;
}

interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}

function notificationId(item: NotificationItem): string {
  return String(item.id ?? item._id ?? '');
}

export function NotificationBell() {
  const { user, apiRequest } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const result = await apiRequest<NotificationsResponse>('/notifications/me?limit=25');
      setItems(result.items ?? []);
      setUnreadCount(result.unreadCount ?? 0);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Notifications could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [apiRequest, user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnreadCount(0);
      return;
    }
    void refresh();
    const interval = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(interval);
  }, [user, refresh]);

  if (!user) return null;

  async function openNotification(item: NotificationItem) {
    const id = notificationId(item);
    if (!item.readAt && id) {
      try {
        await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
        setItems((current) => current.map((value) => notificationId(value) === id ? { ...value, readAt: new Date().toISOString() } : value));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Could not mark notification as read.');
      }
    }
    setOpen(false);
    if (item.linkUrl) navigate(item.linkUrl);
  }

  async function markAllRead() {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || now })));
      setUnreadCount(0);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update notifications.');
    }
  }

  return (
    <div className="notification-bell-wrap">
      <button
        className={`notification-bell${open ? ' notification-bell--active' : ''}`}
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        onClick={() => { setOpen((value) => !value); if (!open) void refresh(); }}
      >
        <span aria-hidden="true">♧</span>
        {unreadCount > 0 && <span className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {open && (
        <section className="notification-panel" aria-label="Your notifications">
          <div className="notification-panel__header"><div><strong>Notifications</strong><small>{unreadCount} unread</small></div><div className="notification-panel__actions"><button type="button" onClick={() => void refresh()} aria-label="Refresh notifications">↻</button>{unreadCount > 0 && <button type="button" onClick={() => void markAllRead()}>Mark all read</button>}</div></div>
          {error && <p className="notification-error" role="alert">{error}</p>}
          {loading && items.length === 0 ? <div className="notification-empty">Loading notifications…</div> : items.length ? (
            <div className="notification-list">
              {items.map((item) => (
                <button className={`notification-item${item.readAt ? '' : ' notification-item--unread'}`} type="button" key={notificationId(item)} onClick={() => void openNotification(item)}>
                  <span className="notification-item__dot" aria-hidden="true" />
                  <span className="notification-item__copy"><strong>{item.title}</strong><span>{item.message}</span><small>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</small></span>
                </button>
              ))}
            </div>
          ) : <div className="notification-empty">You are all caught up. New updates will appear here.</div>}
        </section>
      )}
    </div>
  );
}
