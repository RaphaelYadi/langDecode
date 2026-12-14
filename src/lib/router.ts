import { useEffect, useState } from 'react';

export type Route =
  | { name: 'levels' }
  | { name: 'level'; levelId: string }
  | { name: 'review' };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '');

  if (path === 'review') {
    return { name: 'review' };
  }

  if (path.startsWith('level/')) {
    const levelId = decodeURIComponent(path.slice('level/'.length));
    if (levelId) {
      return { name: 'level', levelId };
    }
  }

  return { name: 'levels' };
}

export function routeKey(route: Route): string {
  return route.name === 'level' ? `level:${route.levelId}` : route.name;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return route;
}
