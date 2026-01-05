import { useEffect } from 'preact/hooks';
import { signal, computed } from '@preact/signals';
import { Shell } from './Shell.jsx';
import { CardsView } from './Cards/index.jsx';
import { ListBuilder } from './ListBuilder/index.jsx';
import { PlayMode } from './PlayMode/index.jsx';

// =============================================================================
// Hash-based Router
// =============================================================================
export const currentRoute = signal(getRouteFromHash());

function getRouteFromHash() {
  const hash = window.location.hash.slice(1) || 'cards';
  const [route] = hash.split('/');
  return route;
}

export function navigate(route) {
  window.location.hash = route;
  currentRoute.value = route;
}

// Listen for hash changes
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    currentRoute.value = getRouteFromHash();
  });
}

// =============================================================================
// Route Components Map
// =============================================================================
const routes = {
  cards: CardsView,
  list: ListBuilder,
  play: PlayMode
};

// =============================================================================
// App Component
// =============================================================================
export function App() {
  const route = currentRoute.value;
  const RouteComponent = routes[route] || CardsView;

  return (
    <Shell>
      <RouteComponent />
    </Shell>
  );
}

