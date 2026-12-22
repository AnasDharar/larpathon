import { useEffect } from 'react';
import { useProgressionStore } from '../../store/progressionStore';

/**
 * Gold rubber-stamp achievement toast fired whenever a player unlocks a badge!
 */
export function BadgeToast() {
  const recentBadge = useProgressionStore((s) => s.recentBadge);
  const clearRecentBadge = useProgressionStore((s) => s.clearRecentBadge);

  useEffect(() => {
    if (!recentBadge) return;
    const t = window.setTimeout(clearRecentBadge, 4200);
    return () => window.clearTimeout(t);
  }, [recentBadge, clearRecentBadge]);

  if (!recentBadge) return null;

  return (
    <div className="badge-toast" role="status" aria-live="polite">
      <span className="badge-toast-kicker">★ BADGE UNLOCKED</span>
      <strong>{recentBadge.title}</strong>
      <small>{recentBadge.note}</small>
    </div>
  );
}
