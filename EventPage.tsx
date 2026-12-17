import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, isAbortError } from '../../core/api';
import { formatEventDate, normaliseEvent, type ApiEvent, type PlatformEvent } from './event-types';

export function EventPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [event, setEvent] = useState<PlatformEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiFetch<ApiEvent>(`/events/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((record) => { if (!controller.signal.aborted) setEvent(normaliseEvent(record)); })
      .catch((reason: unknown) => {
        if (controller.signal.aborted || isAbortError(reason)) return;
        setError(reason instanceof Error ? reason.message : 'Event could not be found.');
        setEvent(null);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  if (loading) return <div className="page-container"><div className="loading-panel">Loading event…</div></div>;
  if (!event) return <div className="page-container"><Link className="back-link" to="/events">← All events</Link><section className="empty-state"><h1>Event not found</h1><p>{error || 'This event may have been removed.'}</p><Link className="button button-primary button-inline" to="/events">Browse events</Link></section></div>;

  return (
    <div className="page-container event-detail-page">
      <Link className="back-link" to="/events">← All events</Link>
      <section className="event-detail-hero">
        <span className="section-kicker">{event.isOnline ? 'ONLINE EVENT' : 'COMMUNITY EVENT'}</span>
        <h1>{event.title}</h1>
        <p>{event.description}</p>
        <div className="event-detail-meta"><span>◷ {formatEventDate(event.startsAt)}</span><span>⌖ {event.isOnline ? 'Online' : event.location || 'Location to be confirmed'}</span></div>
      </section>
      <div className="event-detail-note"><strong>Looking forward to seeing you.</strong><p>Contact the event organiser or community team for any access details and updates.</p></div>
    </div>
  );
}
