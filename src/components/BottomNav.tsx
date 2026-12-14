import type { Route } from '../lib/router';
import { dueReviewItems } from '../lib/review';
import { useAppStore } from '../store/useAppStore';

interface BottomNavProps {
  route: Route;
}

export function BottomNav({ route }: BottomNavProps) {
  const progress = useAppStore((state) => state.progress);
  const dueCount = dueReviewItems(progress).length;
  const lessonsActive = route.name === 'levels' || route.name === 'level';

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div className="bottom-nav__inner">
        <a
          href="#/"
          className={`nav-link${lessonsActive ? ' nav-link--active' : ''}`}
          aria-current={lessonsActive ? 'page' : undefined}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
            <path d="M4 19a2 2 0 0 1 2-2h14" />
          </svg>
          <span>Lessons</span>
        </a>

        <a
          href="#/review"
          className={`nav-link${route.name === 'review' ? ' nav-link--active' : ''}`}
          aria-current={route.name === 'review' ? 'page' : undefined}
        >
          <span className="nav-icon-wrap">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path d="M20 4v5h-5" />
            </svg>
            {dueCount > 0 && (
              <span className="nav-badge" aria-label={`${dueCount} due`}>
                {dueCount > 99 ? '99+' : dueCount}
              </span>
            )}
          </span>
          <span>Review</span>
        </a>
      </div>
    </nav>
  );
}
