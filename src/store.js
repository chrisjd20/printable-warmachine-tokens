import { signal, computed } from '@preact/signals';

// =============================================================================
// UI State
// =============================================================================
export const currentRoute = signal('cards'); // 'cards' | 'list' | 'play'
export const selectedFactionId = signal(null);
export const selectedArmyId = signal(null);
export const searchQuery = signal('');
export const isLoading = signal(false);

// =============================================================================
// Force/List Builder State
// =============================================================================
export const forces = signal([]); // Array of ForceData objects
export const currentForceId = signal(null);

export const currentForce = computed(() => {
  if (!currentForceId.value) return null;
  return forces.value.find(f => f.id === currentForceId.value) || null;
});

// Create a new force
export function createForce(armyId, matchTypeId, name = 'New Force') {
  const force = {
    id: crypto.randomUUID(),
    name,
    armyId,
    matchTypeId,
    forceCards: [], // Array of ForceCardData
    commandCardIds: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  
  forces.value = [...forces.value, force];
  currentForceId.value = force.id;
  saveForcesToStorage();
  return force;
}

// Update a force
export function updateForce(forceId, updates) {
  forces.value = forces.value.map(f => 
    f.id === forceId 
      ? { ...f, ...updates, updatedAt: Date.now() }
      : f
  );
  saveForcesToStorage();
}

// Delete a force
export function deleteForce(forceId) {
  forces.value = forces.value.filter(f => f.id !== forceId);
  if (currentForceId.value === forceId) {
    currentForceId.value = null;
  }
  saveForcesToStorage();
}

// Add a card to force
export function addCardToForce(forceId, cardGuid, selectedOptions = [], selectedSpells = [], additionalCost = 0) {
  const forceCard = {
    id: crypto.randomUUID(),
    cardGuid,
    selectedOptions, // Flat array of all selected option GUIDs
    selectedSpells, // Selected spell rack spells
    additionalPointCost: additionalCost, // Extra cost from options
    cardOption1Ids: [],
    cardOption2Ids: [],
    cardOption3Ids: [],
    cardOption4Ids: [],
    cardOption5Ids: [],
    cardOption6Ids: [],
    spellCardIds: selectedSpells,
    attachedForceCardIds: [],
    parentForceCardId: null
  };
  
  forces.value = forces.value.map(f => {
    if (f.id !== forceId) return f;
    return {
      ...f,
      forceCards: [...f.forceCards, forceCard],
      updatedAt: Date.now()
    };
  });
  saveForcesToStorage();
  return forceCard;
}

// Remove a card from force
export function removeCardFromForce(forceId, forceCardId) {
  forces.value = forces.value.map(f => {
    if (f.id !== forceId) return f;
    return {
      ...f,
      forceCards: f.forceCards.filter(fc => fc.id !== forceCardId),
      updatedAt: Date.now()
    };
  });
  saveForcesToStorage();
}

// =============================================================================
// Match/Play Mode State
// =============================================================================
export const matches = signal([]); // Array of MatchData objects
export const currentMatchId = signal(null);

export const currentMatch = computed(() => {
  if (!currentMatchId.value) return null;
  return matches.value.find(m => m.id === currentMatchId.value) || null;
});

// Create a new match from a force
export function createMatch(forceId) {
  const force = forces.value.find(f => f.id === forceId);
  if (!force) return null;
  
  const match = {
    id: crypto.randomUUID(),
    forceId,
    oppForceIds: [],
    started: false,
    matchCards: force.forceCards.map(fc => ({
      forceCardId: fc.id,
      cardGuid: fc.cardGuid,
      healthBoxes: {}, // Will be initialized based on health type
      focusFury: 0,
      statusEffects: [],
      activeSpells: [],
      usedAbilities: []
    })),
    usedCommandCardIds: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  
  matches.value = [...matches.value, match];
  currentMatchId.value = match.id;
  saveMatchesToStorage();
  return match;
}

// Update match card health
export function updateMatchCardHealth(matchId, forceCardId, healthUpdates) {
  matches.value = matches.value.map(m => {
    if (m.id !== matchId) return m;
    return {
      ...m,
      matchCards: m.matchCards.map(mc => {
        if (mc.forceCardId !== forceCardId) return mc;
        return { ...mc, healthBoxes: { ...mc.healthBoxes, ...healthUpdates } };
      }),
      updatedAt: Date.now()
    };
  });
  saveMatchesToStorage();
}

// Toggle status effect on a match card
export function toggleStatusEffect(matchId, forceCardId, effect) {
  matches.value = matches.value.map(m => {
    if (m.id !== matchId) return m;
    return {
      ...m,
      matchCards: m.matchCards.map(mc => {
        if (mc.forceCardId !== forceCardId) return mc;
        const hasEffect = mc.statusEffects.includes(effect);
        return {
          ...mc,
          statusEffects: hasEffect
            ? mc.statusEffects.filter(e => e !== effect)
            : [...mc.statusEffects, effect]
        };
      }),
      updatedAt: Date.now()
    };
  });
  saveMatchesToStorage();
}

// Delete a match
export function deleteMatch(matchId) {
  matches.value = matches.value.filter(m => m.id !== matchId);
  if (currentMatchId.value === matchId) {
    currentMatchId.value = null;
  }
  saveMatchesToStorage();
}

// =============================================================================
// Persistence
// =============================================================================
const FORCES_KEY = 'wmcompanion_forces';
const MATCHES_KEY = 'wmcompanion_matches';

export function loadFromStorage() {
  try {
    const savedForces = localStorage.getItem(FORCES_KEY);
    if (savedForces) {
      forces.value = JSON.parse(savedForces);
    }
    
    const savedMatches = localStorage.getItem(MATCHES_KEY);
    if (savedMatches) {
      matches.value = JSON.parse(savedMatches);
    }
  } catch (e) {
    console.error('Failed to load from storage:', e);
  }
}

function saveForcesToStorage() {
  try {
    localStorage.setItem(FORCES_KEY, JSON.stringify(forces.value));
  } catch (e) {
    console.error('Failed to save forces:', e);
  }
}

function saveMatchesToStorage() {
  try {
    localStorage.setItem(MATCHES_KEY, JSON.stringify(matches.value));
  } catch (e) {
    console.error('Failed to save matches:', e);
  }
}

// Initialize storage on load
loadFromStorage();

