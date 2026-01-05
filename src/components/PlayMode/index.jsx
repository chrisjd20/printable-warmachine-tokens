import { useState, useMemo } from 'preact/hooks';
import { signal } from '@preact/signals';
import {
  getName,
  getCard,
  getCardType,
  getFaction,
  getArmy,
  getMatchType,
  getModelsForCard,
  getSpellsForCard
} from '../../data.js';
import {
  forces,
  matches,
  currentMatchId,
  currentMatch,
  createMatch,
  deleteMatch,
  updateMatchCardHealth,
  toggleStatusEffect
} from '../../store.js';
import { FactionIcon, PortraitImage } from '../shared/FactionIcon.jsx';
import { HealthTracker } from './HealthTracker.jsx';
import './playmode.css';

// =============================================================================
// State
// =============================================================================
const viewState = signal('list'); // 'list' | 'select-force' | 'play'
const selectedMatchCardId = signal(null);

// =============================================================================
// Status Effects
// =============================================================================
const STATUS_EFFECTS = [
  { id: 'fire', name: 'Fire', icon: '🔥', color: '#ef4444' },
  { id: 'corrosion', name: 'Corrosion', icon: '☠️', color: '#22c55e' },
  { id: 'knockdown', name: 'Knocked Down', icon: '⬇️', color: '#f59e0b' },
  { id: 'stationary', name: 'Stationary', icon: '🧊', color: '#3b82f6' },
  { id: 'blind', name: 'Blind', icon: '👁️', color: '#8b5cf6' },
  { id: 'disruption', name: 'Disruption', icon: '⚡', color: '#06b6d4' },
  { id: 'shadow', name: 'Shadow Bound', icon: '🌑', color: '#1f2937' }
];

// =============================================================================
// Play Mode View
// =============================================================================
export function PlayMode() {
  const view = viewState.value;
  
  if (view === 'select-force') {
    return <SelectForceView />;
  }
  
  if (view === 'play' && currentMatchId.value) {
    return <PlayView />;
  }
  
  return <MatchListView />;
}

// =============================================================================
// Match List View
// =============================================================================
function MatchListView() {
  const savedMatches = matches.value;
  
  return (
    <div class="play-view">
      <header class="play-header">
        <h1>Play Mode</h1>
        <button 
          class="btn btn-primary"
          onClick={() => viewState.value = 'select-force'}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <circle cx="12" cy="12" r="10" />
          </svg>
          Start Game
        </button>
      </header>
      
      {savedMatches.length === 0 ? (
        <div class="empty-state">
          <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10" />
            <path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          </svg>
          <p>No active games</p>
          <p class="text-sm text-muted">Start a game from one of your army lists</p>
        </div>
      ) : (
        <div class="match-list">
          {savedMatches.map(match => (
            <MatchListItem key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Match List Item
// =============================================================================
function MatchListItem({ match }) {
  const force = forces.value.find(f => f.id === match.forceId);
  const army = force ? getArmy(force.armyId) : null;
  const faction = army ? getFaction(army.factionId) : null;
  
  const handleResume = () => {
    currentMatchId.value = match.id;
    viewState.value = 'play';
  };
  
  const handleDelete = () => {
    if (confirm('End this game?')) {
      deleteMatch(match.id);
    }
  };
  
  return (
    <div class="match-list-item">
      <button class="match-list-content" onClick={handleResume}>
        {faction && <FactionIcon faction={faction} size={40} />}
        <div class="match-list-info">
          <span class="match-list-name">{force?.name || 'Unknown Force'}</span>
          <span class="match-list-meta">
            {match.matchCards.length} units • {match.started ? 'In Progress' : 'Not Started'}
          </span>
        </div>
        <span class="match-resume-badge">Resume</span>
      </button>
      <button class="match-delete-btn" onClick={handleDelete} title="End game">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// =============================================================================
// Select Force View
// =============================================================================
function SelectForceView() {
  const savedForces = forces.value;
  
  const handleBack = () => {
    viewState.value = 'list';
  };
  
  const handleSelectForce = (forceId) => {
    const match = createMatch(forceId);
    if (match) {
      viewState.value = 'play';
    }
  };
  
  return (
    <div class="play-view">
      <header class="play-header">
        <button class="back-btn" onClick={handleBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </button>
        <h1>Select List</h1>
      </header>
      
      {savedForces.length === 0 ? (
        <div class="empty-state">
          <p>No army lists</p>
          <p class="text-sm text-muted">Create a list first in the Lists tab</p>
        </div>
      ) : (
        <div class="force-select-list">
          {savedForces.map(force => {
            const army = getArmy(force.armyId);
            const faction = army ? getFaction(army.factionId) : null;
            const matchType = getMatchType(force.matchTypeId);
            
            return (
              <button 
                key={force.id}
                class="force-select-item"
                onClick={() => handleSelectForce(force.id)}
              >
                {faction && <FactionIcon faction={faction} size={40} />}
                <div class="force-select-info">
                  <span class="force-select-name">{force.name}</span>
                  <span class="force-select-meta">
                    {getName(army?.name)} • {force.forceCards.length} units
                  </span>
                </div>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Play View (Active Game)
// =============================================================================
function PlayView() {
  const match = currentMatch.value;
  
  if (!match) {
    viewState.value = 'list';
    return null;
  }
  
  const force = forces.value.find(f => f.id === match.forceId);
  const army = force ? getArmy(force.armyId) : null;
  const faction = army ? getFaction(army.factionId) : null;
  
  const handleBack = () => {
    currentMatchId.value = null;
    selectedMatchCardId.value = null;
    viewState.value = 'list';
  };
  
  // If a card is selected, show detail view
  if (selectedMatchCardId.value) {
    const matchCard = match.matchCards.find(mc => mc.forceCardId === selectedMatchCardId.value);
    if (matchCard) {
      return (
        <MatchCardDetail 
          match={match}
          matchCard={matchCard}
          onBack={() => selectedMatchCardId.value = null}
        />
      );
    }
  }
  
  return (
    <div class="play-view">
      <header class="play-header compact" style={{ '--faction-color': faction?.hexColor || '#333' }}>
        <button class="back-btn" onClick={handleBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div class="play-header-info">
          <span class="play-header-name">{force?.name}</span>
        </div>
      </header>
      
      <div class="match-cards-list">
        {match.matchCards.map(mc => (
          <MatchCardItem 
            key={mc.forceCardId}
            matchCard={mc}
            onClick={() => selectedMatchCardId.value = mc.forceCardId}
          />
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Match Card Item (Unit in game)
// =============================================================================
function MatchCardItem({ matchCard, onClick }) {
  const card = getCard(matchCard.cardGuid);
  if (!card) return null;
  
  const cardType = getCardType(card.cardTypeId);
  const models = getModelsForCard(card);
  const primaryModel = models[0];
  
  // Calculate health percentage
  const maxHealth = parseInt(card.healthValue1) || 0;
  const damageTaken = Object.values(matchCard.healthBoxes || {}).filter(v => v === true).length;
  const healthPercent = maxHealth > 0 ? ((maxHealth - damageTaken) / maxHealth) * 100 : 100;
  
  const hasEffects = matchCard.statusEffects && matchCard.statusEffects.length > 0;
  
  return (
    <button class="match-card-item" onClick={onClick}>
      <PortraitImage card={card} size={48} />
      
      <div class="match-card-info">
        <div class="match-card-header">
          <span class="match-card-name">{getName(card.name)}</span>
          {hasEffects && (
            <span class="match-card-effects">
              {matchCard.statusEffects.map(effectId => {
                const effect = STATUS_EFFECTS.find(e => e.id === effectId);
                return effect ? <span key={effectId} title={effect.name}>{effect.icon}</span> : null;
              })}
            </span>
          )}
        </div>
        <span class="match-card-type">{getName(cardType?.name)}</span>
      </div>
      
      {/* Health bar */}
      {maxHealth > 0 && (
        <div class="match-card-health">
          <div class="health-bar">
            <div 
              class="health-bar-fill"
              style={{ 
                width: `${healthPercent}%`,
                background: healthPercent > 50 ? 'var(--accent-success)' : 
                           healthPercent > 25 ? 'var(--accent-warning)' : 'var(--accent-danger)'
              }}
            />
          </div>
          <span class="health-text">{maxHealth - damageTaken}/{maxHealth}</span>
        </div>
      )}
      
      <svg class="match-card-chevron" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M9 18l6-6-6-6" />
      </svg>
    </button>
  );
}

// =============================================================================
// Match Card Detail View
// =============================================================================
function MatchCardDetail({ match, matchCard, onBack }) {
  const card = getCard(matchCard.cardGuid);
  if (!card) return null;
  
  const cardType = getCardType(card.cardTypeId);
  const models = getModelsForCard(card);
  const spells = getSpellsForCard(card);
  const primaryModel = models[0];
  
  const handleToggleEffect = (effectId) => {
    toggleStatusEffect(match.id, matchCard.forceCardId, effectId);
  };
  
  return (
    <div class="match-card-detail fade-in">
      <header class="match-detail-header">
        <button class="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </button>
      </header>
      
      {/* Unit Header */}
      <div class="match-unit-header">
        <PortraitImage card={card} size={64} />
        <div class="match-unit-info">
          <h1 class="match-unit-name">{getName(card.name)}</h1>
          <span class="match-unit-type">{getName(cardType?.name)}</span>
        </div>
      </div>
      
      {/* Quick Stats */}
      {primaryModel && (
        <div class="quick-stats">
          <div class="quick-stat">
            <span class="quick-stat-label">DEF</span>
            <span class="quick-stat-value">{primaryModel.statDEF || '-'}</span>
          </div>
          <div class="quick-stat">
            <span class="quick-stat-label">ARM</span>
            <span class="quick-stat-value">{primaryModel.statARM || '-'}</span>
          </div>
          {primaryModel.statARC && (
            <div class="quick-stat">
              <span class="quick-stat-label">FOCUS</span>
              <span class="quick-stat-value">{matchCard.focusFury || 0}/{primaryModel.statARC}</span>
            </div>
          )}
          {primaryModel.statFURY && (
            <div class="quick-stat">
              <span class="quick-stat-label">FURY</span>
              <span class="quick-stat-value">{matchCard.focusFury || 0}/{primaryModel.statFURY}</span>
            </div>
          )}
        </div>
      )}
      
      {/* Health Tracker */}
      <section class="match-section">
        <h2 class="section-title">Health</h2>
        <HealthTracker 
          card={card}
          matchCard={matchCard}
          matchId={match.id}
        />
      </section>
      
      {/* Status Effects */}
      <section class="match-section">
        <h2 class="section-title">Status Effects</h2>
        <div class="status-effects-grid">
          {STATUS_EFFECTS.map(effect => {
            const isActive = matchCard.statusEffects?.includes(effect.id);
            return (
              <button
                key={effect.id}
                class={`status-effect-btn ${isActive ? 'active' : ''}`}
                onClick={() => handleToggleEffect(effect.id)}
                style={{ '--effect-color': effect.color }}
              >
                <span class="status-effect-icon">{effect.icon}</span>
                <span class="status-effect-name">{effect.name}</span>
              </button>
            );
          })}
        </div>
      </section>
      
      {/* Active Spells */}
      {spells.length > 0 && (
        <section class="match-section">
          <h2 class="section-title">Spells</h2>
          <div class="spells-grid">
            {spells.map(spell => {
              const isUpkeep = spell.statDUR?.toLowerCase().includes('up');
              const isActive = matchCard.activeSpells?.includes(spell.guidStr);
              
              return (
                <div key={spell.guidStr} class={`spell-item ${isActive ? 'active' : ''}`}>
                  <div class="spell-item-header">
                    <span class="spell-item-name">{getName(spell.name)}</span>
                    <span class="spell-item-cost">{spell.statCOST}</span>
                  </div>
                  {isUpkeep && (
                    <span class="spell-upkeep-badge">Upkeep</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

