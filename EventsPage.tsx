import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../core/auth/AuthContext';
import { apiFetch, isAbortError } from '../../core/api';
import { useDebounce } from '../../core/hooks/useDebounce';
import { formatEventDate, normaliseEvent, type ApiEvent, type PlatformEvent } from './event-types';

export function EventsPage() {
  const { user, apiRequest } = useAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [events, setEvents] = useState<PlatformEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [location, setLocation] = useState('');
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const query = debouncedSearch.trim();
    const suffix = query ? `?search=${encodeURIComponent(query)}` : '';
    setLoading(true);
    setError('');
    apiFetch<ApiEvent[]>(`/events${suffix}`, { signal: controller.signal })
      .then((records) => {
        if (!controller.signal.aborted) setEvents(records.map(normaliseEvent));
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted || isAbortError(reason)) return;
        setError(reason instanceof Error ? reason.message : 'Unable to load events.');
        setEvents([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch]);

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [events],
  );

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const created = await apiRequest<ApiEvent>('/events', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(), description: description.trim(),
          startsAt: new Date(startsAt).toISOString(), location: location.trim(), isOnline,
        }),
      });
      setEvents((current) => [...current, normaliseEvent(created)]);
      setTitle(''); setDescription(''); setStartsAt(''); setLocation(''); setIsOnline(false);
      setShowForm(false);
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Unable to create event.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-container events-page">
      <section className="events-hero">
        <div>
          <span className="section-kicker">GET TOGETHER</span>
          <h1>Events that bring<br /><span>people together.</span></h1>
          <p>Discover meetups, workshops, conversations and activities happening across the community.</p>
        </div>
        <div className="events-hero-art" aria-hidden="true">✳</div>
      </section>

      <section className="events-section">
        <div className="section-heading">
          <div><span className="section-kicker">THE CALENDAR</span><h2>Upcoming events</h2><p>Find something to learn, share or take part in.</p></div>
          {user && <button className="button button-primary" type="button" onClick={() => setShowForm((value) => !value)}>{showForm ? 'Close form' : '+ Create event'}</button>}
        </div>

        {showForm && user && (
          <form className="event-create-form" onSubmit={createEvent}>
            <div className="event-form-heading"><h3>Create an event</h3><p>Events are published to the shared directory.</p></div>
            <label className="form-label">Event title<input className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} maxLength={120} required /></label>
            <label className="form-label">Description<textarea className="form-input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={3000} rows={3} required /></label>
            <div className="event-form-row">
              <label className="form-label">Date and time<input className="form-input" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required /></label>
              <label className="form-label">Location<input className="form-input" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={180} placeholder="Venue or town" disabled={isOnline} /></label>
            </div>
            <label className="event-online-toggle"><input type="checkbox" checked={isOnline} onChange={(e) => setIsOnline(e.target.checked)} /> This is an online event</label>
            {formError && <p className="form-message form-message--error" role="alert">{formError}</p>}
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Publishing…' : 'Publish event'}</button>
          </form>
        )}

        <label className="search-field events-search"><span className="search-icon" aria-hidden="true">⌕</span><span className="sr-only">Search events</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events, places or topics…" /></label>
        {error && <p className="preview-notice" role="alert">{error} Check that the API is running and ENABLE_EVENTS_MODULE=true.</p>}
        {loading ? <div className="loading-panel">Loading events…</div> : sortedEvents.length ? (
          <div className="event-grid">
            {sortedEvents.map((item) => (
              <article className="event-card" key={item.id}>
                <div className="event-card__date"><span>{new Date(item.startsAt).toLocaleDateString(undefined, { month: 'short' })}</span><strong>{new Date(item.startsAt).toLocaleDateString(undefined, { day: '2-digit' })}</strong></div>
                <div className="event-card__body"><span className="eyebrow">{item.isOnline ? 'ONLINE EVENT' : 'COMMUNITY EVENT'}</span><h3>{item.title}</h3><p>{item.description}</p><div className="event-card__meta"><span>◷ {formatEventDate(item.startsAt)}</span><span>⌖ {item.isOnline ? 'Online' : item.location || 'Location TBC'}</span></div><Link className="text-link" to={`/events/${item.id}`}>View event <span aria-hidden="true">→</span></Link></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><div className="empty-state__icon" aria-hidden="true">✳</div><h3>No events found</h3><p>{search ? 'Try another search term.' : 'There are no events yet. Sign in and create the first one.'}</p></div>
        )}
      </section>
    </div>
  );
}
