import { useState, useMemo } from 'preact/hooks';
import { 
  getName, 
  getCardOptionsForCard, 
  hasCardOptions,
  hasSpellRack,
  getSpellRackCount,
  getCardOption,
  getSpellsForCard
} from '../../data.js';
import { PortraitImage } from './FactionIcon.jsx';
import './CardOptionsModal.css';

// =============================================================================
// Card Options Modal
// Shown when adding a card with customizable options to a force
// =============================================================================
export function CardOptionsModal({ card, onConfirm, onCancel }) {
  const cardOptions = useMemo(() => getCardOptionsForCard(card), [card]);
  const availableSpells = useMemo(() => getSpellsForCard(card), [card]);
  const spellRackCount = useMemo(() => getSpellRackCount(card), [card]);
  const hasSpellRackOption = spellRackCount > 0 && availableSpells.length > 0;
  
  // Initialize selections - one for each slot, tracking selected option IDs
  const [selections, setSelections] = useState(() => {
    const initial = {};
    cardOptions.forEach(slot => {
      // For each slot, initialize with empty selection (user must choose)
      initial[slot.slot] = [];
    });
    return initial;
  });
  
  // Spell rack selections
  const [selectedSpells, setSelectedSpells] = useState([]);
  
  // Check if all required selections are made
  const isValid = useMemo(() => {
    // Check card options
    for (const slot of cardOptions) {
      const selected = selections[slot.slot] || [];
      if (selected.length < slot.count) {
        return false;
      }
    }
    // Spell rack is optional - user can select 0 to max spells
    return true;
  }, [selections, cardOptions]);
  
  // Calculate total additional cost from selections
  const additionalCost = useMemo(() => {
    let total = 0;
    for (const slot of cardOptions) {
      const selected = selections[slot.slot] || [];
      for (const optionId of selected) {
        const option = getCardOption(optionId);
        if (option?.pointCost) {
          total += parseInt(option.pointCost) || 0;
        }
      }
    }
    // Spells don't typically add point cost, but could in future
    return total;
  }, [selections, cardOptions]);
  
  const handleSelectOption = (slotNum, optionId, maxCount) => {
    setSelections(prev => {
      const current = prev[slotNum] || [];
      
      // Toggle selection
      if (current.includes(optionId)) {
        // Remove it
        return {
          ...prev,
          [slotNum]: current.filter(id => id !== optionId)
        };
      } else {
        // Add it (respecting max count)
        if (current.length < maxCount) {
          return {
            ...prev,
            [slotNum]: [...current, optionId]
          };
        } else if (maxCount === 1) {
          // Replace single selection
          return {
            ...prev,
            [slotNum]: [optionId]
          };
        }
      }
      return prev;
    });
  };
  
  const handleSelectSpell = (spellId) => {
    setSelectedSpells(prev => {
      if (prev.includes(spellId)) {
        return prev.filter(id => id !== spellId);
      } else if (prev.length < spellRackCount) {
        return [...prev, spellId];
      } else if (spellRackCount === 1) {
        return [spellId];
      }
      return prev;
    });
  };
  
  const handleConfirm = () => {
    if (isValid) {
      // Flatten selections into array of selected option IDs
      const selectedOptions = [];
      for (const slot of cardOptions) {
        const selected = selections[slot.slot] || [];
        selectedOptions.push(...selected);
      }
      onConfirm(selectedOptions, selectedSpells, additionalCost);
    }
  };
  
  return (
    <div class="modal-overlay" onClick={onCancel}>
      <div class="card-options-modal" onClick={(e) => e.stopPropagation()}>
        <header class="modal-header">
          <PortraitImage card={card} size={48} />
          <div class="modal-header-info">
            <h2>{getName(card.name)}</h2>
            <span class="modal-subtitle">Configure Card Options</span>
          </div>
          <button class="modal-close" onClick={onCancel}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>
        
        <div class="modal-body">
          {cardOptions.map(slot => (
            <OptionSlotSection
              key={slot.slot}
              slot={slot}
              selected={selections[slot.slot] || []}
              onSelect={(optionId) => handleSelectOption(slot.slot, optionId, slot.count)}
            />
          ))}
          
          {/* Spell Rack Section */}
          {hasSpellRackOption && (
            <SpellRackSection
              spells={availableSpells}
              maxSelections={spellRackCount}
              selected={selectedSpells}
              onSelect={handleSelectSpell}
            />
          )}
        </div>
        
        <footer class="modal-footer">
          <div class="modal-cost-info">
            <span class="base-cost">Base: {card.pointCost || 0} pts</span>
            {additionalCost > 0 && (
              <span class="additional-cost">+{additionalCost} pts</span>
            )}
            <span class="total-cost">
              Total: {(parseInt(card.pointCost) || 0) + additionalCost} pts
            </span>
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button 
              class="btn btn-primary" 
              onClick={handleConfirm}
              disabled={!isValid}
            >
              Add to List
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

// =============================================================================
// Option Slot Section
// =============================================================================
function OptionSlotSection({ slot, selected, onSelect }) {
  return (
    <div class="option-slot-section">
      <div class="option-slot-header">
        <h3>{slot.name}</h3>
        <span class="selection-count">
          {selected.length}/{slot.count} selected
        </span>
      </div>
      
      <div class="option-choices-grid">
        {slot.choices.map(option => {
          const isSelected = selected.includes(option.guidStr);
          const name = getName(option.name);
          const cost = option.pointCost;
          
          return (
            <button
              key={option.guidStr}
              class={`option-choice-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(option.guidStr)}
            >
              {option.portraitPath && (
                <img 
                  src={`./warmachine_data/Media${option.portraitPath}`}
                  alt=""
                  class="option-choice-portrait"
                  loading="lazy"
                  onError={(e) => e.target.style.display = 'none'}
                />
              )}
              <div class="option-choice-info">
                <span class="option-choice-name">{name}</span>
                {cost && <span class="option-choice-cost">+{cost} pts</span>}
              </div>
              {isSelected && (
                <svg class="option-check" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// Spell Rack Section
// =============================================================================
function SpellRackSection({ spells, maxSelections, selected, onSelect }) {
  return (
    <div class="option-slot-section spell-rack-section">
      <div class="option-slot-header">
        <h3>Spell Rack</h3>
        <span class="selection-count">
          {selected.length}/{maxSelections} selected
        </span>
      </div>
      
      <div class="spell-choices-grid">
        {spells.map(spell => {
          const isSelected = selected.includes(spell.guidStr);
          
          return (
            <button
              key={spell.guidStr}
              class={`spell-choice-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(spell.guidStr)}
            >
              <div class="spell-choice-header">
                <span class="spell-choice-name">{getName(spell.name)}</span>
                <span class="spell-choice-cost">COST {spell.statCOST}</span>
              </div>
              <div class="spell-choice-stats">
                <span>RNG {spell.statRNG}</span>
                {spell.statAOE && spell.statAOE !== '-' && <span>AOE {spell.statAOE}</span>}
                {spell.statPOW && spell.statPOW !== '-' && <span>POW {spell.statPOW}</span>}
              </div>
              {isSelected && (
                <svg class="option-check" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// Helper - Check if card needs options modal
// =============================================================================
export function cardNeedsOptionsModal(card) {
  return hasCardOptions(card) || hasSpellRack(card);
}

export default CardOptionsModal;

