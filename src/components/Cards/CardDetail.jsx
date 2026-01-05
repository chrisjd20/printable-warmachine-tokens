import { useMemo, useState } from 'preact/hooks';
import { 
  getName, 
  getCard,
  getFaction,
  getCardType,
  getModelsForCard,
  getSpellsForCard,
  getKeywordsForCard,
  getCardAbilitiesForCard,
  getModelAbilitiesForModel,
  getModelAdvantagesForModel,
  getWeaponsForModel,
  getCardOptionsForCard,
  getCardOption
} from '../../data.js';
import { FactionIcon, PortraitImage } from '../shared/FactionIcon.jsx';
import { HealthDisplay } from '../shared/HealthDisplay.jsx';
import '../shared/HealthDisplay.css';

// =============================================================================
// Card Detail View
// =============================================================================
export function CardDetail({ cardGuid, onClose }) {
  const card = useMemo(() => getCard(cardGuid), [cardGuid]);
  
  if (!card) {
    return (
      <div class="card-detail">
        <header class="card-detail-header">
          <button class="back-btn" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Back
          </button>
        </header>
        <div class="empty-state">
          <p>Card not found</p>
        </div>
      </div>
    );
  }
  
  const faction = getFaction(card.factionId);
  const cardType = getCardType(card.cardTypeId);
  const models = getModelsForCard(card);
  const spells = getSpellsForCard(card);
  const keywords = getKeywordsForCard(card);
  const cardAbilities = getCardAbilitiesForCard(card);
  const cardOptions = getCardOptionsForCard(card);
  
  const featName = getName(card.featName);
  const featDesc = getName(card.featDescription);
  const fieldAllowance = card.fieldAllowance;
  
  return (
    <div class="card-detail fade-in">
      {/* Header */}
      <header class="card-detail-header">
        <button class="back-btn" onClick={onClose}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </button>
      </header>
      
      {/* Hero section */}
      <div class="card-hero" style={{ '--faction-color': faction?.hexColor || '#333' }}>
        <PortraitImage card={card} size={100} />
        <div class="card-hero-info">
          <h1 class="card-hero-name">{getName(card.name)}</h1>
          <div class="card-hero-meta">
            <span class="card-hero-type">{getName(cardType?.name)}</span>
            <span class="card-hero-cost">{card.pointCost || '-'} pts</span>
          </div>
          {faction && (
            <div class="card-hero-faction">
              <FactionIcon faction={faction} size={20} />
              <span>{getName(faction.name)}</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Keywords */}
      {keywords.length > 0 && (
        <section class="card-section">
          <h2 class="section-title">Keywords</h2>
          <div class="keywords-list">
            {keywords.map(kw => (
              <span key={kw.guidStr} class="keyword-badge">
                {getName(kw.name)}
              </span>
            ))}
          </div>
        </section>
      )}
      
      {/* Models & Stats */}
      {models.map((model, idx) => (
        <ModelSection key={model.guidStr} model={model} isFirst={idx === 0} />
      ))}
      
      {/* Feat */}
      {featName && (
        <section class="card-section">
          <h2 class="section-title">Feat: {featName}</h2>
          <p class="ability-desc">{featDesc}</p>
        </section>
      )}
      
      {/* Card Abilities */}
      {cardAbilities.length > 0 && (
        <section class="card-section">
          <h2 class="section-title">Abilities</h2>
          {cardAbilities.map(ability => (
            <div key={ability.guidStr} class="ability-item">
              <h3 class="ability-name">{getName(ability.name)}</h3>
              <p class="ability-desc">{getName(ability.description)}</p>
            </div>
          ))}
        </section>
      )}
      
      {/* Spells */}
      {spells.length > 0 && (
        <section class="card-section">
          <h2 class="section-title">Spells</h2>
          <div class="spells-list">
            {spells.map(spell => (
              <SpellCard key={spell.guidStr} spell={spell} />
            ))}
          </div>
        </section>
      )}
      
      {/* Card Options (Head, Arms, etc.) */}
      {cardOptions.length > 0 && (
        <section class="card-section">
          <h2 class="section-title">Card Options</h2>
          <div class="card-options-list">
            {cardOptions.map(optionSlot => (
              <CardOptionSlot 
                key={optionSlot.slot} 
                optionSlot={optionSlot} 
              />
            ))}
          </div>
        </section>
      )}
      
      {/* Health Info */}
      {card.healthType && card.healthType !== 'None' && card.healthType !== "Don't Display" && (
        <section class="card-section">
          <h2 class="section-title">Health</h2>
          <HealthDisplay card={card} />
        </section>
      )}
      
      {/* Field Allowance */}
      {fieldAllowance && (
        <section class="card-section">
          <h2 class="section-title">Field Allowance</h2>
          <div class="field-allowance">
            <span class={`fa-value ${fieldAllowance === 'C' ? 'character' : ''}`}>
              {fieldAllowance === 'C' ? 'Character (Unique)' : fieldAllowance}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}

// =============================================================================
// Model Section
// =============================================================================
function ModelSection({ model, isFirst }) {
  const abilities = getModelAbilitiesForModel(model);
  const advantages = getModelAdvantagesForModel(model);
  const weapons = getWeaponsForModel(model);
  
  return (
    <section class="card-section model-section">
      {!isFirst && <h2 class="section-title">{getName(model.name)}</h2>}
      
      {/* Stats Grid */}
      <div class="stats-grid">
        <StatBox label="SPD" value={model.statSPD} />
        <StatBox label="STR" value={model.statSTR} />
        <StatBox label="MAT" value={model.statMAT} />
        <StatBox label="RAT" value={model.statRAT} />
        <StatBox label="DEF" value={model.statDEF} />
        <StatBox label="ARM" value={model.statARM} />
        {model.statARC && <StatBox label="ARC" value={model.statARC} />}
        {model.statFURY && <StatBox label="FURY" value={model.statFURY} />}
        {model.statCTRL && <StatBox label="CTRL" value={model.statCTRL} />}
        {model.statTHR && <StatBox label="THR" value={model.statTHR} />}
        {model.statESS && <StatBox label="ESS" value={model.statESS} />}
      </div>
      
      {/* Model Advantages */}
      {advantages.length > 0 && (
        <div class="advantages-list">
          {advantages.map(adv => (
            <span key={adv.guidStr} class="advantage-badge" title={getName(adv.description)}>
              {getName(adv.name)}
            </span>
          ))}
        </div>
      )}
      
      {/* Weapons */}
      {weapons.length > 0 && (
        <div class="weapons-list">
          {weapons.map(weapon => (
            <WeaponRow key={weapon.guidStr} weapon={weapon} />
          ))}
        </div>
      )}
      
      {/* Model Abilities */}
      {abilities.length > 0 && (
        <div class="model-abilities">
          {abilities.map(ability => (
            <div key={ability.guidStr} class="ability-item compact">
              <h4 class="ability-name">{getName(ability.name)}</h4>
              <p class="ability-desc">{getName(ability.description)}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// =============================================================================
// Stat Box
// =============================================================================
function StatBox({ label, value }) {
  if (!value || value === '-' || value === '') return null;
  return (
    <div class="stat-box">
      <span class="stat-box-label">{label}</span>
      <span class="stat-box-value">{value}</span>
    </div>
  );
}

// =============================================================================
// Weapon Row
// =============================================================================
function WeaponRow({ weapon }) {
  const isMelee = weapon.weaponType === 'Melee' || weapon.statRNG === '-' || weapon.statRNG === '0.5';
  
  return (
    <div class={`weapon-row ${isMelee ? 'melee' : 'ranged'}`}>
      <div class="weapon-header">
        <span class="weapon-icon">{isMelee ? '⚔️' : '🎯'}</span>
        <span class="weapon-name">{getName(weapon.name)}</span>
      </div>
      <div class="weapon-stats">
        {!isMelee && <span class="weapon-stat">RNG {weapon.statRNG}</span>}
        {weapon.statROF && weapon.statROF !== '-' && (
          <span class="weapon-stat">ROF {weapon.statROF}</span>
        )}
        {weapon.statAOE && weapon.statAOE !== '-' && (
          <span class="weapon-stat">AOE {weapon.statAOE}</span>
        )}
        <span class="weapon-stat">
          {isMelee ? `P+S ${weapon.statPOW}` : `POW ${weapon.statPOW}`}
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// Spell Card
// =============================================================================
function SpellCard({ spell }) {
  return (
    <div class="spell-card">
      <div class="spell-header">
        <span class="spell-name">{getName(spell.name)}</span>
        <span class="spell-cost">{spell.statCOST}</span>
      </div>
      <div class="spell-stats">
        <span>RNG {spell.statRNG}</span>
        {spell.statAOE && spell.statAOE !== '-' && <span>AOE {spell.statAOE}</span>}
        {spell.statPOW && spell.statPOW !== '-' && <span>POW {spell.statPOW}</span>}
        {spell.statDUR && spell.statDUR !== '-' && <span>DUR {spell.statDUR}</span>}
        {spell.statOFF && spell.statOFF !== '-' && <span>OFF {spell.statOFF}</span>}
      </div>
      <p class="spell-desc">{getName(spell.description)}</p>
    </div>
  );
}

// =============================================================================
// Card Option Slot (e.g., Head, Left Arm, Right Arm)
// =============================================================================
function CardOptionSlot({ optionSlot }) {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div class="card-option-slot">
      <button 
        class={`card-option-header ${expanded ? 'expanded' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        <span class="card-option-name">{optionSlot.name}</span>
        <span class="card-option-count">
          {optionSlot.choices.length} option{optionSlot.choices.length !== 1 ? 's' : ''}
          {optionSlot.count > 1 && ` (select ${optionSlot.count})`}
        </span>
        <svg 
          class={`card-option-chevron ${expanded ? 'expanded' : ''}`}
          viewBox="0 0 24 24" 
          width="18" 
          height="18" 
          fill="none" 
          stroke="currentColor" 
          stroke-width="2"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      
      {expanded && (
        <div class="card-option-choices">
          {optionSlot.choices.map(option => (
            <CardOptionChoice key={option.guidStr} option={option} />
          ))}
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Card Option Choice (individual option like "Head - Aggressive")
// =============================================================================
function CardOptionChoice({ option }) {
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const name = getName(option.name);
  const pointCost = option.pointCost;
  
  // Get granted abilities/models/weapons info
  const hasDetails = option.grantedCardAbilityIds?.length > 0 ||
                    option.grantedModelAbilityIds?.length > 0 ||
                    option.grantedWeaponIds?.length > 0 ||
                    option.grantedModelIds?.length > 0 ||
                    option.grantedModelAdvantageIds?.length > 0;
  
  return (
    <div class="card-option-choice">
      <button 
        class={`card-option-choice-header ${detailsExpanded ? 'expanded' : ''}`}
        onClick={() => hasDetails && setDetailsExpanded(!detailsExpanded)}
      >
        {option.portraitPath && (
          <img 
            src={`./warmachine_data/Media${option.portraitPath}`} 
            alt="" 
            class="card-option-portrait"
            loading="lazy"
            onError={(e) => e.target.style.display = 'none'}
          />
        )}
        <span class="card-option-choice-name">{name}</span>
        {pointCost && <span class="card-option-choice-cost">+{pointCost} pts</span>}
        {hasDetails && (
          <svg 
            class={`card-option-chevron ${detailsExpanded ? 'expanded' : ''}`}
            viewBox="0 0 24 24" 
            width="16" 
            height="16" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="2"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        )}
      </button>
      
      {detailsExpanded && hasDetails && (
        <div class="card-option-choice-details">
          <CardOptionDetails option={option} />
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Card Option Details (granted abilities, weapons, etc.)
// =============================================================================
function CardOptionDetails({ option }) {
  // This would show granted abilities, weapons, model advantages, etc.
  // For now, just show a summary
  const details = [];
  
  if (option.grantedCardAbilityIds?.length > 0) {
    details.push(`${option.grantedCardAbilityIds.length} card abilities`);
  }
  if (option.grantedModelAbilityIds?.length > 0) {
    details.push(`${option.grantedModelAbilityIds.length} model abilities`);
  }
  if (option.grantedWeaponIds?.length > 0) {
    details.push(`${option.grantedWeaponIds.length} weapons`);
  }
  if (option.grantedModelIds?.length > 0) {
    details.push(`${option.grantedModelIds.length} models`);
  }
  if (option.grantedModelAdvantageIds?.length > 0) {
    details.push(`${option.grantedModelAdvantageIds.length} advantages`);
  }
  
  // Show stat adjustments if present
  const statAdj = option.grantedStatAdj || [];
  if (statAdj.length > 0) {
    details.push(`Stat adjustments: ${statAdj.join(', ')}`);
  }
  
  return (
    <div class="option-details-content">
      {details.length > 0 ? (
        <p class="option-details-summary">Grants: {details.join(', ')}</p>
      ) : (
        <p class="option-details-summary">No additional details available</p>
      )}
    </div>
  );
}

