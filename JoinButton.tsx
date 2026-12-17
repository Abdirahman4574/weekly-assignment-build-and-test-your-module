import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

interface JoinButtonProps {
  communityId: string;
  isDemo?: boolean;
}

interface MembershipRecord {
  communityId?: string | { _id?: string; id?: string };
}

function getCommunityId(membership: MembershipRecord): string {
  if (typeof membership.communityId === 'string') return membership.communityId;
  return String(membership.communityId?._id ?? membership.communityId?.id ?? '');
}

export function JoinButton({ communityId, isDemo = false }: JoinButtonProps) {
  const { user, apiRequest } = useAuth();
  const location = useLocation();
  const [joined, setJoined] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(Boolean(user));
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user || !communityId || isDemo) {
      setChecking(false);
      setJoined(false);
      return;
    }

    const controller = new AbortController();
    setChecking(true);
    apiRequest<MembershipRecord[]>('/memberships/me', { signal: controller.signal })
      .then((memberships) => {
        if (!controller.signal.aborted) {
          setJoined(memberships.some((membership) => getCommunityId(membership) === communityId));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage('Membership status could not be checked.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });

    return () => controller.abort();
  }, [user, communityId, isDemo, apiRequest]);

  if (!user) {
    return (
      <div className="join-action">
        <Link className="button button-primary button-full" to="/login" state={{ from: location }}>
          Sign in to join
        </Link>
      </div>
    );
  }

  async function handleJoin() {
    if (isDemo) {
      setMessage('This is preview data. Connect the API and use a real community record to join.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      await apiRequest('/memberships', {
        method: 'POST',
        body: JSON.stringify({ communityId }),
      });
      setJoined(true);
      setMessage('You joined this community successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to join this community.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="join-action">
      <button
        className={`button ${joined ? 'button-secondary' : 'button-primary'} button-full`}
        type="button"
        onClick={handleJoin}
        disabled={loading || checking || joined}
      >
        {checking ? 'Checking membership…' : loading ? 'Joining…' : joined ? '✓ Joined' : 'Join community'}
      </button>
      {message && <p className="form-message" role="status">{message}</p>}
    </div>
  );
}
