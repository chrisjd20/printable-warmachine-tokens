import { currentRoute, navigate } from './App.jsx';

// =============================================================================
// Icons (inline SVG for performance)
// =============================================================================
const CardsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M12 8v8" />
    <path d="M8 12h8" />
  </svg>
);

const ListIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    <path d="M9 14l2 2 4-4" />
  </svg>
);

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
    <circle cx="12" cy="12" r="10" />
  </svg>
);

const TokensIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="4" />
  </svg>
);

// =============================================================================
// Navigation Item
// =============================================================================
function NavItem({ route, icon: Icon, label, external }) {
  const isActive = currentRoute.value === route;
  
  if (external) {
    return (
      <a href={external} class="nav-item" target="_blank" rel="noopener noreferrer">
        <Icon />
        <span>{label}</span>
      </a>
    );
  }
  
  return (
    <button 
      class={`nav-item ${isActive ? 'active' : ''}`}
      onClick={() => navigate(route)}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon />
      <span>{label}</span>
    </button>
  );
}

// =============================================================================
// Shell Component
// =============================================================================
export function Shell({ children }) {
  return (
    <div class="app-container">
      <main class="app-content">
        {children}
      </main>
      
      <nav class="app-nav" aria-label="Main navigation">
        <NavItem route="cards" icon={CardsIcon} label="Cards" />
        <NavItem route="list" icon={ListIcon} label="Lists" />
        <NavItem route="play" icon={PlayIcon} label="Play" />
        <NavItem external="./tokens.html" icon={TokensIcon} label="Tokens" />
      </nav>
    </div>
  );
}

