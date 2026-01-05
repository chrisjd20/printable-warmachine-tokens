import { useState, useMemo, useEffect } from 'preact/hooks';
import { signal, computed } from '@preact/signals';
import { 
  data, 
  getName, 
  getLiveFactions, 
  getFaction, 
  getCardType,
  getModelsForCard,
  getCardsForArmy,
  getArmiesForFaction,
  getArmiesByEdition,
  isPrimeArmy,
  getArmy
} from '../../data.js';
import { SearchBar } from '../shared/SearchBar.jsx';
import { FactionIcon, ArmyIcon, PortraitImage } from '../shared/FactionIcon.jsx';
import { VirtualList } from '../shared/VirtualList.jsx';
import { CardDetail } from './CardDetail.jsx';
import './cards.css';

// =============================================================================
// State
// =============================================================================
const selectedFactionId = signal(null);
const selectedArmyId = signal(null);
const searchQuery = signal('');
const selectedCardGuid = signal(null);

// Detect if we're in desktop mode (for split view)
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' && window.innerWidth >= 1024
  );
  
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return isDesktop;
}

// =============================================================================
// Cards View
// =============================================================================
export function CardsView() {
  const factions = useMemo(() => getLiveFactions(), []);
  const isDesktop = useIsDesktop();
  
  // On mobile, keep the existing navigation pattern
  if (!isDesktop) {
  // If a card is selected, show detail view
  if (selectedCardGuid.value) {
    return (
      <CardDetail 
        cardGuid={selectedCardGuid.value} 
        onClose={() => selectedCardGuid.value = null}
      />
    );
  }
  
  // If a faction is selected but no army, show army selection
  if (selectedFactionId.value && !selectedArmyId.value) {
    return (
      <ArmySelectionView 
        factionGuid={selectedFactionId.value}
        onBack={() => selectedFactionId.value = null}
        onSelectArmy={(armyGuid) => selectedArmyId.value = armyGuid}
      />
    );
  }
  
  // If both faction and army are selected, show cards for that army
  if (selectedFactionId.value && selectedArmyId.value) {
    return (
      <ArmyCardsView 
        armyGuid={selectedArmyId.value}
        onBack={() => selectedArmyId.value = null}
        onSelectCard={(cardGuid) => selectedCardGuid.value = cardGuid}
      />
    );
  }
  
  // Default: show faction selection
  return (
    <div class="cards-view">
      <header class="cards-header">
        <h1 class="cards-title">Cards</h1>
        <SearchBar 
          value={searchQuery.value}
          onInput={(v) => searchQuery.value = v}
          placeholder="Search all cards..."
        />
      </header>
      
      {/* If searching, show all cards filtered */}
        {searchQuery.value.trim() ? (
          <SearchResultsView query={searchQuery.value} />
        ) : (
          <FactionSelectionView 
            factions={factions}
            onSelectFaction={(guid) => selectedFactionId.value = guid}
          />
        )}
      </div>
    );
  }
  
  // Desktop: Split view layout
  return (
    <div class="split-view-container">
      {/* Left panel - List */}
      <div class="split-view-list">
        <CardsListPanel factions={factions} />
      </div>
      
      {/* Right panel - Detail */}
      <div class="split-view-detail">
        {selectedCardGuid.value ? (
          <CardDetail 
            cardGuid={selectedCardGuid.value} 
            onClose={() => selectedCardGuid.value = null}
          />
        ) : (
          <div class="split-view-detail-empty">
            <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <path d="M3 9h18" />
              <path d="M9 21V9" />
            </svg>
            <p>Select a card to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Cards List Panel (for desktop split view)
// =============================================================================
function CardsListPanel({ factions }) {
  // If a faction is selected but no army, show army selection
  if (selectedFactionId.value && !selectedArmyId.value) {
    return (
      <ArmySelectionView 
        factionGuid={selectedFactionId.value}
        onBack={() => selectedFactionId.value = null}
        onSelectArmy={(armyGuid) => selectedArmyId.value = armyGuid}
      />
    );
  }
  
  // If both faction and army are selected, show cards for that army
  if (selectedFactionId.value && selectedArmyId.value) {
    return (
      <ArmyCardsView 
        armyGuid={selectedArmyId.value}
        onBack={() => selectedArmyId.value = null}
        onSelectCard={(cardGuid) => selectedCardGuid.value = cardGuid}
        selectedCardGuid={selectedCardGuid.value}
      />
    );
  }
  
  // Default: show faction selection or search
  return (
    <div class="cards-view">
      <header class="cards-header">
        <h1 class="cards-title">Cards</h1>
        <SearchBar 
          value={searchQuery.value}
          onInput={(v) => searchQuery.value = v}
          placeholder="Search all cards..."
        />
      </header>
      
      {searchQuery.value.trim() ? (
        <SearchResultsView query={searchQuery.value} />
      ) : (
        <FactionSelectionView 
          factions={factions}
          onSelectFaction={(guid) => selectedFactionId.value = guid}
        />
      )}
    </div>
  );
}

// =============================================================================
// Faction Selection View
// =============================================================================
function FactionSelectionView({ factions, onSelectFaction }) {
  // Sort factions alphabetically
  const sortedFactions = useMemo(() => {
    return [...factions].sort((a, b) => getName(a.name).localeCompare(getName(b.name)));
  }, [factions]);
  
  return (
    <div class="faction-selection">
      <div class="section-label">Select a Faction</div>
      <div class="faction-grid">
        {sortedFactions.map(faction => (
          <button
            key={faction.guidStr}
            class="faction-card"
            onClick={() => onSelectFaction(faction.guidStr)}
            style={{ '--faction-color': faction.hexColor }}
          >
            <FactionIcon faction={faction} size={48} />
            <span class="faction-card-name">{getName(faction.name)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Army Selection View
// =============================================================================
function ArmySelectionView({ factionGuid, onBack, onSelectArmy }) {
  const faction = getFaction(factionGuid);
  const { prime: primeArmies, legacy: legacyArmies } = useMemo(
    () => getArmiesByEdition(factionGuid),
    [factionGuid]
  );
  
  return (
    <div class="cards-view">
      <header class="cards-header with-back" style={{ '--faction-color': faction?.hexColor || '#333' }}>
        <button class="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div class="header-info">
          <FactionIcon faction={faction} size={32} />
          <h1 class="cards-title">{getName(faction?.name)}</h1>
        </div>
      </header>
      
      <div class="army-selection">
        {/* Prime (MKIV) Armies */}
        {primeArmies.length > 0 && (
          <div class="army-section">
            <div class="section-label">
              <span class="edition-badge prime">PRIME</span>
              Armies
            </div>
            <div class="army-list">
              {primeArmies.map(army => (
                <ArmyCard 
                  key={army.guidStr} 
                  army={army}
                  faction={faction}
                  onClick={() => onSelectArmy(army.guidStr)}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Legacy Armies */}
        {legacyArmies.length > 0 && (
          <div class="army-section">
            <div class="section-label">
              <span class="edition-badge legacy">LEGACY</span>
              Armies
            </div>
            <div class="army-list">
              {legacyArmies.map(army => (
                <ArmyCard 
                  key={army.guidStr} 
                  army={army}
                  faction={faction}
                  onClick={() => onSelectArmy(army.guidStr)}
                />
              ))}
            </div>
          </div>
        )}
        
        {primeArmies.length === 0 && legacyArmies.length === 0 && (
          <div class="empty-state">
            <p>No armies found for this faction</p>
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Army Card
// =============================================================================
function ArmyCard({ army, faction, onClick }) {
  // Count cards in this army
  const cardCount = useMemo(() => {
    const cards = getCardsForArmy(army.guidStr);
    return cards.length;
  }, [army.guidStr]);
  
  const isPrime = isPrimeArmy(army);
  
  return (
    <button class={`army-card ${isPrime ? 'prime' : 'legacy'}`} onClick={onClick}>
      <ArmyIcon army={army} size={40} />
      <div class="army-card-info">
        <span class="army-card-name">{getName(army.name)}</span>
        <span class="army-card-count">{cardCount} cards</span>
      </div>
      <svg class="army-card-chevron" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M9 18l6-6-6-6" />
      </svg>
    </button>
  );
}

// =============================================================================
// Army Cards View (cards within an army)
// =============================================================================
function ArmyCardsView({ armyGuid, onBack, onSelectCard, selectedCardGuid = null }) {
  const army = getArmy(armyGuid);
  const faction = army ? getFaction(army.factionId) : null;
  const [localSearch, setLocalSearch] = useState('');
  
  // Get cards for this army
  const cards = useMemo(() => {
    let armyCards = getCardsForArmy(armyGuid);
    
    // Filter by search
    const query = localSearch.toLowerCase().trim();
    if (query) {
      armyCards = armyCards.filter(c => 
        getName(c.name).toLowerCase().includes(query)
      );
    }
    
    // Sort by card type, then name
    armyCards.sort((a, b) => {
      const typeA = getCardType(a.cardTypeId);
      const typeB = getCardType(b.cardTypeId);
      const sortA = typeA?.listSortOrder || 99;
      const sortB = typeB?.listSortOrder || 99;
      if (sortA !== sortB) return sortA - sortB;
      return getName(a.name).localeCompare(getName(b.name));
    });
    
    return armyCards;
  }, [armyGuid, localSearch]);
  
  // Group by card type
  const groupedCards = useMemo(() => {
    const groups = {};
    cards.forEach(card => {
      const cardType = getCardType(card.cardTypeId);
      const typeName = getName(cardType?.name) || 'Other';
      if (!groups[typeName]) groups[typeName] = [];
      groups[typeName].push(card);
    });
    return groups;
  }, [cards]);
  
  const isPrime = army && isPrimeArmy(army);
  
  return (
    <div class="cards-view">
      <header class="cards-header with-back" style={{ '--faction-color': faction?.hexColor || '#333' }}>
        <button class="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div class="header-info">
          <ArmyIcon army={army} size={32} />
          <div>
            <h1 class="cards-title">{getName(army?.name)}</h1>
            <span class={`edition-badge small ${isPrime ? 'prime' : 'legacy'}`}>
              {isPrime ? 'PRIME' : 'LEGACY'}
            </span>
          </div>
        </div>
      </header>
      
      <div class="army-cards-search">
        <SearchBar
          value={localSearch}
          onInput={setLocalSearch}
          placeholder={`Search ${getName(army?.name)}...`}
        />
      </div>
      
      <div class="cards-count">
        {cards.length} cards
      </div>
      
      <div class="army-cards-list">
        {Object.entries(groupedCards).map(([typeName, typeCards]) => (
          <div key={typeName} class="card-type-group">
            <div class="card-type-header">{typeName}</div>
            {typeCards.map(card => (
              <CardListItem 
                key={card.guidStr}
                card={card} 
                onClick={() => onSelectCard(card.guidStr)}
                isSelected={selectedCardGuid === card.guidStr}
              />
            ))}
          </div>
        ))}
        
        {cards.length === 0 && (
          <div class="empty-state">
            <p>No cards found</p>
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Search Results View
// =============================================================================
function SearchResultsView({ query }) {
  const filteredCards = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return [];
    
    return data.cards
      .filter(c => c.isLive && !c.deleted && getName(c.name).toLowerCase().includes(q))
      .sort((a, b) => getName(a.name).localeCompare(getName(b.name)))
      .slice(0, 100); // Limit results
  }, [query]);
  
  return (
    <div class="search-results">
      <div class="cards-count">
        {filteredCards.length === 100 ? '100+' : filteredCards.length} results for "{query}"
      </div>
      
      <VirtualList
        items={filteredCards}
        itemHeight={80}
        renderItem={(card) => (
          <CardListItem 
            card={card} 
            onClick={() => selectedCardGuid.value = card.guidStr}
            showFaction
          />
        )}
        emptyMessage="No cards found"
      />
    </div>
  );
}

// =============================================================================
// Card List Item
// =============================================================================
function CardListItem({ card, onClick, showFaction = false, isSelected = false }) {
  const faction = getFaction(card.factionId);
  const cardType = getCardType(card.cardTypeId);
  const models = getModelsForCard(card);
  const primaryModel = models[0];
  const fieldAllowance = card.fieldAllowance;
  
  return (
    <button class={`card-list-item ${isSelected ? 'selected' : ''}`} onClick={onClick}>
      <PortraitImage card={card} size={56} />
      
      <div class="card-list-info">
        <div class="card-list-header">
          <span class="card-list-name">{getName(card.name)}</span>
          <span class="card-list-cost">{card.pointCost || '-'} pts</span>
        </div>
        
        <div class="card-list-meta">
          <span class="card-list-type">{getName(cardType?.name) || 'Unknown'}</span>
          {showFaction && faction && (
            <>
              <span class="card-list-sep">•</span>
              <span class="card-list-faction" style={{ color: faction.hexColor }}>
                {getName(faction.name)}
              </span>
            </>
          )}
        </div>
        
        {primaryModel && (
          <div class="card-list-stats">
            <StatBadge label="SPD" value={primaryModel.statSPD} />
            <StatBadge label="MAT" value={primaryModel.statMAT} />
            <StatBadge label="DEF" value={primaryModel.statDEF} />
            <StatBadge label="ARM" value={primaryModel.statARM} />
          </div>
        )}
      </div>
      
      {/* Field Allowance Badge */}
      {fieldAllowance && (
        <span class={`fa-badge ${fieldAllowance === 'C' ? 'character' : ''}`}>
          FA: {fieldAllowance}
        </span>
      )}
      
      <svg class="card-list-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M9 18l6-6-6-6" />
      </svg>
    </button>
  );
}

// =============================================================================
// Stat Badge
// =============================================================================
function StatBadge({ label, value }) {
  if (!value || value === '-') return null;
  return (
    <span class="stat-badge">
      <span class="stat-label">{label}</span>
      <span class="stat-value">{value}</span>
    </span>
  );
}
