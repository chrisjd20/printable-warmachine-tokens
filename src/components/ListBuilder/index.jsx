import { useState, useMemo } from 'preact/hooks';
import { signal, computed } from '@preact/signals';
import { 
  data, 
  getName, 
  getLiveFactions, 
  getArmiesForFaction,
  getArmiesByEdition,
  isPrimeArmy,
  getLiveMatchTypes,
  getCardsForArmy,
  getFaction,
  getArmy,
  getMatchType,
  getCard,
  getCardType,
  getModelsForCard,
  hasCardOptions,
  hasSpellRack,
  cardNeedsConfiguration,
  getCardOption
} from '../../data.js';
import { 
  forces, 
  currentForceId, 
  currentForce,
  createForce,
  updateForce,
  deleteForce,
  addCardToForce,
  removeCardFromForce
} from '../../store.js';
import { FactionIcon, ArmyIcon, PortraitImage } from '../shared/FactionIcon.jsx';
import { SearchBar } from '../shared/SearchBar.jsx';
import { VirtualList } from '../shared/VirtualList.jsx';
import { ForceValidation } from './Validation.jsx';
import { CardOptionsModal } from '../shared/CardOptionsModal.jsx';
import './listbuilder.css';

// =============================================================================
// State
// =============================================================================
const viewState = signal('list'); // 'list' | 'create' | 'edit' | 'add-card'
const selectedFactionId = signal(null);
const selectedArmyId = signal(null);
const selectedMatchTypeId = signal(null);
const cardSearchQuery = signal('');

// =============================================================================
// List Builder View
// =============================================================================
export function ListBuilder() {
  const view = viewState.value;
  
  if (view === 'create') {
    return <CreateForceView />;
  }
  
  if (view === 'edit' && currentForceId.value) {
    return <EditForceView />;
  }
  
  if (view === 'add-card' && currentForceId.value) {
    return <AddCardView />;
  }
  
  return <ForceListView />;
}

// =============================================================================
// Force List View (shows all saved lists)
// =============================================================================
function ForceListView() {
  const savedForces = forces.value;
  const [collapsedFactions, setCollapsedFactions] = useState({});
  
  // Group forces by faction
  const groupedForces = useMemo(() => {
    const groups = {};
    for (const force of savedForces) {
      const army = getArmy(force.armyId);
      const faction = army ? getFaction(army.factionId) : null;
      const factionId = faction?.guidStr || 'unknown';
      const factionName = faction ? getName(faction.name) : 'Unknown Faction';
      
      if (!groups[factionId]) {
        groups[factionId] = {
          faction,
          factionName,
          forces: []
        };
      }
      groups[factionId].forces.push(force);
    }
    
    // Sort groups by faction name
    return Object.entries(groups)
      .sort((a, b) => a[1].factionName.localeCompare(b[1].factionName));
  }, [savedForces]);
  
  const toggleFaction = (factionId) => {
    setCollapsedFactions(prev => ({
      ...prev,
      [factionId]: !prev[factionId]
    }));
  };
  
  return (
    <div class="list-view">
      <header class="list-header">
        <h1>Army Lists</h1>
        <button 
          class="btn btn-primary"
          onClick={() => viewState.value = 'create'}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New List
        </button>
      </header>
      
      {savedForces.length === 0 ? (
        <div class="empty-state">
          <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p>No army lists yet</p>
          <p class="text-sm text-muted">Create your first list to get started</p>
        </div>
      ) : (
        <div class="force-list">
          {groupedForces.map(([factionId, group]) => (
            <div key={factionId} class="faction-force-group">
              <button 
                class="faction-group-header"
                onClick={() => toggleFaction(factionId)}
                style={{ '--faction-color': group.faction?.hexColor || '#333' }}
              >
                {group.faction && <FactionIcon faction={group.faction} size={24} />}
                <span class="faction-group-name">{group.factionName}</span>
                <span class="faction-group-count">{group.forces.length}</span>
                <svg 
                  class={`faction-group-chevron ${collapsedFactions[factionId] ? 'collapsed' : ''}`}
                  viewBox="0 0 24 24" 
                  width="20" 
                  height="20" 
                  fill="none" 
                  stroke="currentColor" 
                  stroke-width="2"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              
              {!collapsedFactions[factionId] && (
                <div class="faction-force-list">
                  {group.forces.map(force => (
            <ForceListItem key={force.id} force={force} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Force List Item
// =============================================================================
function ForceListItem({ force }) {
  const army = getArmy(force.armyId);
  const faction = army ? getFaction(army.factionId) : null;
  const matchType = getMatchType(force.matchTypeId);
  
  // Calculate total points
  const totalPoints = useMemo(() => {
    let points = 0;
    for (const fc of force.forceCards) {
      const card = getCard(fc.cardGuid);
      if (card) {
        points += parseInt(card.pointCost) || 0;
      }
    }
    return points;
  }, [force.forceCards]);
  
  const maxPoints = matchType?.points || 0;
  
  const handleEdit = () => {
    currentForceId.value = force.id;
    viewState.value = 'edit';
  };
  
  const handleDelete = () => {
    if (confirm(`Delete "${force.name}"?`)) {
      deleteForce(force.id);
    }
  };
  
  return (
    <div class="force-list-item">
      <button class="force-list-content" onClick={handleEdit}>
        {faction && <FactionIcon faction={faction} size={40} />}
        <div class="force-list-info">
          <span class="force-list-name">{force.name}</span>
          <span class="force-list-meta">
            {getName(army?.name)} • {getName(matchType?.name)}
          </span>
        </div>
        <div class="force-list-points">
          <span class={totalPoints > maxPoints ? 'over-limit' : ''}>
            {totalPoints}/{maxPoints}
          </span>
          <span class="force-list-pts-label">pts</span>
        </div>
      </button>
      <button class="force-delete-btn" onClick={handleDelete} title="Delete list">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}

// =============================================================================
// Create Force View
// =============================================================================
function CreateForceView() {
  const [step, setStep] = useState(1);
  const [customName, setCustomName] = useState('');
  const factions = useMemo(() => getLiveFactions(), []);
  
  // Get armies grouped by edition (Prime/Legacy)
  const { prime: primeArmies, legacy: legacyArmies } = useMemo(() => {
    if (!selectedFactionId.value) return { prime: [], legacy: [] };
    return getArmiesByEdition(selectedFactionId.value);
  }, [selectedFactionId.value]);
  
  // Sort match types by points (ascending)
  const matchTypes = useMemo(() => {
    const types = getLiveMatchTypes();
    return [...types].sort((a, b) => (a.points || 0) - (b.points || 0));
  }, []);
  
  const handleCreate = () => {
    if (!selectedArmyId.value || !selectedMatchTypeId.value) return;
    
    const army = getArmy(selectedArmyId.value);
    const matchType = getMatchType(selectedMatchTypeId.value);
    // Use custom name if provided, otherwise generate default name
    const name = customName.trim() || `${getName(army?.name)} ${getName(matchType?.name)}`;
    
    createForce(selectedArmyId.value, selectedMatchTypeId.value, name);
    
    // Reset and go to edit
    selectedFactionId.value = null;
    selectedArmyId.value = null;
    selectedMatchTypeId.value = null;
    setCustomName('');
    viewState.value = 'edit';
  };
  
  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
      if (step === 3) setCustomName('');
    } else {
      viewState.value = 'list';
      selectedFactionId.value = null;
      selectedArmyId.value = null;
      selectedMatchTypeId.value = null;
      setCustomName('');
    }
  };
  
  return (
    <div class="create-force-view">
      <header class="list-header">
        <button class="back-btn" onClick={handleBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </button>
        <h1>New List</h1>
      </header>
      
      {/* Step 1: Select Faction */}
      {step === 1 && (
        <section class="create-step">
          <h2>Select Faction</h2>
          <div class="faction-grid">
            {factions.map(faction => (
              <button
                key={faction.guidStr}
                class={`faction-select-btn ${selectedFactionId.value === faction.guidStr ? 'selected' : ''}`}
                onClick={() => {
                  selectedFactionId.value = faction.guidStr;
                  selectedArmyId.value = null;
                  setStep(2);
                }}
                style={{ '--faction-color': faction.hexColor }}
              >
                <FactionIcon faction={faction} size={48} />
                <span>{getName(faction.name)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      
      {/* Step 2: Select Army - Grouped by Prime/Legacy */}
      {step === 2 && (
        <section class="create-step">
          <h2>Select Army</h2>
          
          {/* Prime (MKIV) Armies */}
          {primeArmies.length > 0 && (
            <div class="army-section">
              <div class="section-label">
                <span class="edition-badge prime">PRIME</span>
                Armies
              </div>
              <div class="army-list">
                {primeArmies.map(army => (
                  <button
                    key={army.guidStr}
                    class={`army-select-btn ${selectedArmyId.value === army.guidStr ? 'selected' : ''}`}
                    onClick={() => {
                      selectedArmyId.value = army.guidStr;
                      setStep(3);
                    }}
                  >
                    <ArmyIcon army={army} size={32} />
                    <span>{getName(army.name)}</span>
                    {army.isUnlimited && <span class="badge badge-secondary">Unlimited</span>}
                  </button>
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
              <button
                key={army.guidStr}
                class={`army-select-btn ${selectedArmyId.value === army.guidStr ? 'selected' : ''}`}
                onClick={() => {
                  selectedArmyId.value = army.guidStr;
                  setStep(3);
                }}
              >
                <ArmyIcon army={army} size={32} />
                <span>{getName(army.name)}</span>
                {army.isUnlimited && <span class="badge badge-secondary">Unlimited</span>}
              </button>
            ))}
          </div>
            </div>
          )}
          
          {primeArmies.length === 0 && legacyArmies.length === 0 && (
            <div class="empty-state">
              <p>No armies found for this faction</p>
            </div>
          )}
        </section>
      )}
      
      {/* Step 3: Select Match Type & Name */}
      {step === 3 && (
        <section class="create-step">
          <h2>Select Game Size</h2>
          <div class="matchtype-list">
            {matchTypes.map(mt => (
              <button
                key={mt.guidStr}
                class={`matchtype-select-btn ${selectedMatchTypeId.value === mt.guidStr ? 'selected' : ''}`}
                onClick={() => selectedMatchTypeId.value = mt.guidStr}
              >
                <span class="matchtype-points">{mt.points}</span>
                <div class="matchtype-info">
                  <span class="matchtype-name">{getName(mt.name)}</span>
                  <span class="matchtype-meta">
                    {mt.leaders} leader{mt.leaders !== 1 ? 's' : ''} • {mt.commandCardCount} command cards
                  </span>
                </div>
              </button>
            ))}
          </div>
          
          {selectedMatchTypeId.value && (
            <div class="create-name-section">
              <h2>Name Your List</h2>
              <input
                type="text"
                class="name-input"
                placeholder={`${getName(getArmy(selectedArmyId.value)?.name)} ${getName(getMatchType(selectedMatchTypeId.value)?.name)}`}
                value={customName}
                onInput={(e) => setCustomName(e.target.value)}
              />
            <button class="btn btn-primary btn-lg" onClick={handleCreate}>
              Create List
            </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// =============================================================================
// Edit Force View
// =============================================================================
function EditForceView() {
  const force = currentForce.value;
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  
  if (!force) {
    viewState.value = 'list';
    return null;
  }
  
  const army = getArmy(force.armyId);
  const faction = army ? getFaction(army.factionId) : null;
  const matchType = getMatchType(force.matchTypeId);
  
  // Calculate total points
  const totalPoints = useMemo(() => {
    let points = 0;
    for (const fc of force.forceCards) {
      const card = getCard(fc.cardGuid);
      if (card) {
        points += parseInt(card.pointCost) || 0;
      }
    }
    return points;
  }, [force.forceCards]);
  
  const maxPoints = matchType?.points || 0;
  const isOverLimit = totalPoints > maxPoints;
  
  const handleBack = () => {
    currentForceId.value = null;
    viewState.value = 'list';
  };
  
  const handleAddCard = () => {
    viewState.value = 'add-card';
  };
  
  const handleRemoveCard = (forceCardId) => {
    removeCardFromForce(force.id, forceCardId);
  };
  
  const handleStartEditName = () => {
    setEditedName(force.name);
    setIsEditingName(true);
  };
  
  const handleSaveName = () => {
    if (editedName.trim()) {
      updateForce(force.id, { name: editedName.trim() });
    }
    setIsEditingName(false);
  };
  
  const handleCancelEditName = () => {
    setIsEditingName(false);
    setEditedName('');
  };
  
  return (
    <div class="edit-force-view">
      <header class="force-header" style={{ '--faction-color': faction?.hexColor || '#333' }}>
        <button class="back-btn" onClick={handleBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div class="force-header-info">
          {isEditingName ? (
            <div class="force-name-edit">
              <input
                type="text"
                class="force-name-input"
                value={editedName}
                onInput={(e) => setEditedName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') handleCancelEditName();
                }}
                autoFocus
              />
              <button class="name-save-btn" onClick={handleSaveName} title="Save">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </button>
              <button class="name-cancel-btn" onClick={handleCancelEditName} title="Cancel">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <h1 class="force-name" onClick={handleStartEditName} title="Click to edit name">
              {force.name}
              <svg class="edit-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </h1>
          )}
          <span class="force-meta">{getName(army?.name)} • {getName(matchType?.name)}</span>
        </div>
        <div class={`force-points ${isOverLimit ? 'over-limit' : ''}`}>
          <span class="force-points-current">{totalPoints}</span>
          <span class="force-points-max">/{maxPoints}</span>
        </div>
      </header>
      
      {/* Validation */}
      <ForceValidation force={force} />
      
      {/* Force Cards */}
      <div class="force-cards">
        {force.forceCards.length === 0 ? (
          <div class="empty-state">
            <p>No units in this list</p>
            <button class="btn btn-primary" onClick={handleAddCard}>
              Add Unit
            </button>
          </div>
        ) : (
          <>
            {force.forceCards.map(fc => (
              <ForceCardItem 
                key={fc.id} 
                forceCard={fc} 
                onRemove={() => handleRemoveCard(fc.id)}
              />
            ))}
          </>
        )}
      </div>
      
      {/* Add Card Button */}
      {force.forceCards.length > 0 && (
        <div class="add-card-bar">
          <button class="btn btn-primary btn-lg" onClick={handleAddCard}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add Unit
          </button>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Force Card Item
// =============================================================================
function ForceCardItem({ forceCard, onRemove }) {
  const card = getCard(forceCard.cardGuid);
  if (!card) return null;
  
  const cardType = getCardType(card.cardTypeId);
  const selectedOptions = forceCard.selectedOptions || [];
  const selectedSpells = forceCard.selectedSpells || [];
  const additionalCost = forceCard.additionalPointCost || 0;
  
  // Get names of selected options
  const optionNames = selectedOptions
    .map(id => getCardOption(id))
    .filter(opt => opt)
    .map(opt => getName(opt.name));
  
  // Get names of selected spells
  const spellNames = selectedSpells
    .map(id => {
      // Get spell from card's spells
      const spells = card.spellCardIds || [];
      return data.spellCards?.find(s => s.guidStr === id);
    })
    .filter(spell => spell)
    .map(spell => getName(spell.name));
  
  const totalCost = (parseInt(card.pointCost) || 0) + additionalCost;
  const hasConfigurations = optionNames.length > 0 || spellNames.length > 0;
  
  return (
    <div class="force-card-item">
      <PortraitImage card={card} size={48} />
      <div class="force-card-info">
        <span class="force-card-name">{getName(card.name)}</span>
        <span class="force-card-type">{getName(cardType?.name)}</span>
        {hasConfigurations && (
          <div class="force-card-configs">
            {optionNames.length > 0 && (
              <span class="force-card-options">
                {optionNames.join(', ')}
              </span>
            )}
            {spellNames.length > 0 && (
              <span class="force-card-spells">
                🔮 {spellNames.join(', ')}
              </span>
            )}
          </div>
        )}
      </div>
      <span class="force-card-cost">
        {totalCost} pts
        {additionalCost > 0 && (
          <span class="force-card-extra-cost">(+{additionalCost})</span>
        )}
      </span>
      <button class="force-card-remove" onClick={onRemove} title="Remove">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// =============================================================================
// Add Card View
// =============================================================================
function AddCardView() {
  const force = currentForce.value;
  const [cardForOptions, setCardForOptions] = useState(null); // Card currently being configured
  
  if (!force) {
    viewState.value = 'list';
    return null;
  }
  
  const army = getArmy(force.armyId);
  
  // Get available cards for this army
  const availableCards = useMemo(() => {
    if (!army) return [];
    let cards = getCardsForArmy(army.guidStr);
    
    // Filter by search
    const query = cardSearchQuery.value.toLowerCase().trim();
    if (query) {
      cards = cards.filter(c => getName(c.name).toLowerCase().includes(query));
    }
    
    // Sort by card type, then name
    cards.sort((a, b) => {
      const typeA = getCardType(a.cardTypeId);
      const typeB = getCardType(b.cardTypeId);
      const sortA = typeA?.listSortOrder || 99;
      const sortB = typeB?.listSortOrder || 99;
      if (sortA !== sortB) return sortA - sortB;
      return getName(a.name).localeCompare(getName(b.name));
    });
    
    return cards;
  }, [army, cardSearchQuery.value]);
  
  const handleBack = () => {
    cardSearchQuery.value = '';
    viewState.value = 'edit';
  };
  
  const handleCardClick = (card) => {
    // Check if card has options or spell rack that need to be configured
    if (cardNeedsConfiguration(card)) {
      setCardForOptions(card);
    } else {
      // No options, add directly
      addCardToForce(force.id, card.guidStr);
    }
  };
  
  const handleOptionsConfirm = (selectedOptions, selectedSpells, additionalCost) => {
    if (cardForOptions) {
      addCardToForce(force.id, cardForOptions.guidStr, selectedOptions, selectedSpells, additionalCost);
      setCardForOptions(null);
    }
  };
  
  const handleOptionsCancel = () => {
    setCardForOptions(null);
  };
  
  return (
    <div class="add-card-view">
      <header class="list-header">
        <button class="back-btn" onClick={handleBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </button>
        <h1>Add Unit</h1>
      </header>
      
      <div class="add-card-search">
        <SearchBar
          value={cardSearchQuery.value}
          onInput={(v) => cardSearchQuery.value = v}
          placeholder="Search units..."
        />
      </div>
      
      <div class="cards-count">
        {availableCards.length} available units
      </div>
      
      <VirtualList
        items={availableCards}
        itemHeight={72}
        renderItem={(card) => (
          <AddCardItem 
            card={card} 
            onAdd={() => handleCardClick(card)}
            hasOptions={cardNeedsConfiguration(card)}
          />
        )}
        emptyMessage="No units found"
      />
      
      {/* Card Options Modal */}
      {cardForOptions && (
        <CardOptionsModal
          card={cardForOptions}
          onConfirm={handleOptionsConfirm}
          onCancel={handleOptionsCancel}
        />
      )}
    </div>
  );
}

// =============================================================================
// Add Card Item
// =============================================================================
function AddCardItem({ card, onAdd, hasOptions = false }) {
  const cardType = getCardType(card.cardTypeId);
  
  return (
    <button class="add-card-item" onClick={onAdd}>
      <PortraitImage card={card} size={48} />
      <div class="add-card-info">
        <span class="add-card-name">{getName(card.name)}</span>
        <span class="add-card-type">
          {getName(cardType?.name)}
          {hasOptions && <span class="has-options-badge">Options</span>}
        </span>
      </div>
      <span class="add-card-cost">{card.pointCost} pts</span>
      {hasOptions ? (
        <svg class="add-card-icon options" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 15l-3-3h6l-3 3z" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ) : (
      <svg class="add-card-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 5v14M5 12h14" />
      </svg>
      )}
    </button>
  );
}

