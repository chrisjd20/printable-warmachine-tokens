import { signal } from '@preact/signals';

// =============================================================================
// Data Loading State
// =============================================================================
export const dataReady = signal(false);
export const loadingProgress = signal(0);
export const loadingMessage = signal('Initializing...');

// =============================================================================
// Data Store - In-memory lookup maps for fast access
// =============================================================================
export const data = {
  // Raw collections
  general: null,
  arenas: [],
  editions: [],
  matchTypes: [],
  helpTerms: [],
  rulings: [],
  keywords: [],
  factions: [],
  cardTypes: [],
  modelAdvantages: [],
  weaponQualities: [],
  commandCardAbilities: [],
  cardAbilities: [],
  modelAbilities: [],
  weaponAbilities: [],
  cards: [],
  models: [],
  weapons: [],
  spells: [],
  commandCards: [],
  spellCards: [],
  cardOptions: [],
  armies: [],
  
  // Lookup maps (guidStr -> object)
  byGuid: {
    arenas: new Map(),
    editions: new Map(),
    matchTypes: new Map(),
    helpTerms: new Map(),
    rulings: new Map(),
    keywords: new Map(),
    factions: new Map(),
    cardTypes: new Map(),
    modelAdvantages: new Map(),
    weaponQualities: new Map(),
    commandCardAbilities: new Map(),
    cardAbilities: new Map(),
    modelAbilities: new Map(),
    weaponAbilities: new Map(),
    cards: new Map(),
    models: new Map(),
    weapons: new Map(),
    spells: new Map(),
    commandCards: new Map(),
    spellCards: new Map(),
    cardOptions: new Map(),
    armies: new Map()
  }
};

// =============================================================================
// IndexedDB Configuration
// =============================================================================
const DB_NAME = 'WarmachineCompanion';
const DB_VERSION = 1;
const STORE_NAME = 'gameData';
const DATA_KEY = 'dataGeneral';
const VERSION_KEY = 'dataVersion';

// Data URL - relative to where app is hosted
const DATA_URL = './warmachine_data/data general.json';

// =============================================================================
// IndexedDB Helpers
// =============================================================================
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

async function getFromDB(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(key);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function saveToDB(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(value, key);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

// =============================================================================
// Data Processing
// =============================================================================
function buildLookupMaps(rawData) {
  loadingMessage.value = 'Building lookup tables...';
  
  const collections = [
    'arenas', 'editions', 'matchTypes', 'helpTerms', 'rulings', 'keywords',
    'factions', 'cardTypes', 'modelAdvantages', 'weaponQualities',
    'commandCardAbilities', 'cardAbilities', 'modelAbilities', 'weaponAbilities',
    'cards', 'models', 'weapons', 'spells', 'commandCards', 'spellCards',
    'cardOptions', 'armies'
  ];
  
  // Store general config
  data.general = rawData.general;
  
  // Process each collection
  collections.forEach((collection, index) => {
    const items = rawData[collection] || [];
    data[collection] = items;
    
    // Build guid lookup map
    const map = new Map();
    items.forEach(item => {
      if (item.guidStr) {
        map.set(item.guidStr, item);
      }
    });
    data.byGuid[collection] = map;
    
    loadingProgress.value = 50 + Math.round((index / collections.length) * 50);
  });
  
  loadingMessage.value = 'Ready!';
  loadingProgress.value = 100;
}

// =============================================================================
// Helper Functions for Data Access
// =============================================================================

// Get name from localized name array (first element is English)
export function getName(nameArray) {
  if (!nameArray) return '';
  if (typeof nameArray === 'string') return nameArray;
  return nameArray[0] || '';
}

// Get card by guid
export function getCard(guid) {
  return data.byGuid.cards.get(guid);
}

// Get model by guid
export function getModel(guid) {
  return data.byGuid.models.get(guid);
}

// Get weapon by guid
export function getWeapon(guid) {
  return data.byGuid.weapons.get(guid);
}

// Get spell by guid
export function getSpell(guid) {
  return data.byGuid.spells.get(guid);
}

// Get faction by guid
export function getFaction(guid) {
  return data.byGuid.factions.get(guid);
}

// Get army by guid
export function getArmy(guid) {
  return data.byGuid.armies.get(guid);
}

// Get card type by guid
export function getCardType(guid) {
  return data.byGuid.cardTypes.get(guid);
}

// Get keyword by guid
export function getKeyword(guid) {
  return data.byGuid.keywords.get(guid);
}

// Get match type by guid
export function getMatchType(guid) {
  return data.byGuid.matchTypes.get(guid);
}

// Get card ability by guid
export function getCardAbility(guid) {
  return data.byGuid.cardAbilities.get(guid);
}

// Get model ability by guid
export function getModelAbility(guid) {
  return data.byGuid.modelAbilities.get(guid);
}

// Get weapon ability by guid
export function getWeaponAbility(guid) {
  return data.byGuid.weaponAbilities.get(guid);
}

// Get model advantage by guid
export function getModelAdvantage(guid) {
  return data.byGuid.modelAdvantages.get(guid);
}

// Get command card by guid
export function getCommandCard(guid) {
  return data.byGuid.commandCards.get(guid);
}

// Get card option by guid
export function getCardOption(guid) {
  return data.byGuid.cardOptions.get(guid);
}

// Get spell card by guid
export function getSpellCard(guid) {
  return data.byGuid.spellCards.get(guid);
}

// Get all card options for a card (organized by category)
export function getCardOptionsForCard(card) {
  if (!card) return [];
  
  const options = [];
  
  // Check each option slot (1-6)
  for (let i = 1; i <= 6; i++) {
    const optionName = getName(card[`cardOption${i}Name`]);
    const optionIds = card[`cardOption${i}Ids`] || [];
    const optionCount = parseInt(card[`cardOption${i}Count`]) || 1;
    
    if (optionName && optionIds.length > 0) {
      const choices = optionIds
        .map(id => getCardOption(id))
        .filter(opt => opt && opt.isLive);
      
      if (choices.length > 0) {
        options.push({
          slot: i,
          name: optionName,
          count: optionCount,
          choices
        });
      }
    }
  }
  
  return options;
}

// Check if card has any card options
export function hasCardOptions(card) {
  if (!card) return false;
  for (let i = 1; i <= 6; i++) {
    const optionName = getName(card[`cardOption${i}Name`]);
    const optionIds = card[`cardOption${i}Ids`] || [];
    if (optionName && optionIds.length > 0) return true;
  }
  return false;
}

// Get spell rack count for a card (how many spells can be selected)
export function getSpellRackCount(card) {
  if (!card) return 0;
  const rack = card.spellRackOptions;
  if (!rack || rack === '' || rack === '0') return 0;
  return parseInt(rack) || 0;
}

// Check if card has spell rack
export function hasSpellRack(card) {
  return getSpellRackCount(card) > 0;
}

// Check if card needs any configuration (card options or spell rack)
export function cardNeedsConfiguration(card) {
  return hasCardOptions(card) || hasSpellRack(card);
}

// =============================================================================
// Derived Data Helpers
// =============================================================================

// Get all cards for an army
export function getCardsForArmy(armyGuid) {
  const army = getArmy(armyGuid);
  if (!army) return [];
  
  const includedCardIds = new Set(army.includedCardIds || []);
  const includedKeywordIds = new Set(army.includedKeywordsIds || []);
  const excludedCardIds = new Set(army.excludedCardIds || []);
  
  return data.cards.filter(card => {
    // Skip deleted or non-live cards
    if (card.deleted || !card.isLive) return false;
    
    // Check if excluded
    if (excludedCardIds.has(card.guidStr)) return false;
    
    // Check if faction matches
    if (card.factionId !== army.factionId) return false;
    
    // Check if explicitly included
    if (includedCardIds.has(card.guidStr)) return true;
    
    // Check if has matching keyword (for unlimited armies)
    if (army.isUnlimited) {
      const cardKeywords = card.keywordsIds || [];
      for (const kw of cardKeywords) {
        if (includedKeywordIds.has(kw)) return true;
      }
      return true; // Unlimited armies include all faction cards
    }
    
    // Check keywords for non-unlimited armies
    if (includedKeywordIds.size > 0) {
      const cardKeywords = card.keywordsIds || [];
      for (const kw of cardKeywords) {
        if (includedKeywordIds.has(kw)) return true;
      }
    }
    
    return false;
  });
}

// Get armies for a faction
export function getArmiesForFaction(factionGuid) {
  return data.armies.filter(army => 
    army.factionId === factionGuid && 
    army.isLive && 
    !army.deleted
  );
}

// Get edition by guid
export function getEdition(guid) {
  return data.byGuid.editions.get(guid);
}

// Get armies grouped by edition (Prime/MKIV first, then Legacy)
export function getArmiesByEdition(factionGuid) {
  const armies = getArmiesForFaction(factionGuid);
  
  // Separate by edition
  const mkivArmies = [];
  const legacyArmies = [];
  
  // MKIV edition guid (Prime)
  const MKIV_EDITION_ID = '33131c0f-d709-4d39-a4bb-38ba11f261fa';
  
  armies.forEach(army => {
    if (army.editionId === MKIV_EDITION_ID) {
      mkivArmies.push(army);
    } else {
      legacyArmies.push(army);
    }
  });
  
  // Sort each group by name
  const sortByName = (a, b) => getName(a.name).localeCompare(getName(b.name));
  mkivArmies.sort(sortByName);
  legacyArmies.sort(sortByName);
  
  return { prime: mkivArmies, legacy: legacyArmies };
}

// Check if army is Prime (MKIV) edition
export function isPrimeArmy(army) {
  const MKIV_EDITION_ID = '33131c0f-d709-4d39-a4bb-38ba11f261fa';
  return army.editionId === MKIV_EDITION_ID;
}

// Get all live factions
export function getLiveFactions() {
  return data.factions.filter(f => f.isLive && !f.deleted);
}

// Get all live match types
export function getLiveMatchTypes() {
  return data.matchTypes.filter(mt => mt.isLive && !mt.deleted);
}

// Get models for a card
export function getModelsForCard(card) {
  if (!card || !card.modelIds) return [];
  return card.modelIds.map(id => getModel(id)).filter(Boolean);
}

// Get spells for a card
export function getSpellsForCard(card) {
  if (!card || !card.spellIds) return [];
  return card.spellIds.map(id => getSpell(id)).filter(Boolean);
}

// Get weapons for a model
export function getWeaponsForModel(model) {
  if (!model || !model.weaponIds) return [];
  return model.weaponIds.map(id => getWeapon(id)).filter(Boolean);
}

// Get card abilities for a card
export function getCardAbilitiesForCard(card) {
  if (!card || !card.cardAbilityIds) return [];
  return card.cardAbilityIds.map(id => getCardAbility(id)).filter(Boolean);
}

// Get model abilities for a model
export function getModelAbilitiesForModel(model) {
  if (!model || !model.modelAbilityIds) return [];
  return model.modelAbilityIds.map(id => getModelAbility(id)).filter(Boolean);
}

// Get keywords for a card
export function getKeywordsForCard(card) {
  if (!card || !card.keywordsIds) return [];
  return card.keywordsIds.map(id => getKeyword(id)).filter(Boolean);
}

// Get model advantages for a model
export function getModelAdvantagesForModel(model) {
  if (!model || !model.modelAdvantageIds) return [];
  return model.modelAdvantageIds.map(id => getModelAdvantage(id)).filter(Boolean);
}

// =============================================================================
// Initialize Data
// =============================================================================
export async function initData() {
  try {
    loadingMessage.value = 'Checking cache...';
    loadingProgress.value = 5;
    
    // Try to load from IndexedDB first
    let rawData = await getFromDB(DATA_KEY);
    
    if (!rawData) {
      // Fetch from network
      loadingMessage.value = 'Downloading game data...';
      loadingProgress.value = 10;
      
      const response = await fetch(DATA_URL);
      if (!response.ok) {
        throw new Error(`Failed to fetch data: ${response.status}`);
      }
      
      loadingMessage.value = 'Parsing game data...';
      loadingProgress.value = 30;
      
      rawData = await response.json();
      
      // Save to IndexedDB for next time
      loadingMessage.value = 'Caching data...';
      loadingProgress.value = 45;
      
      await saveToDB(DATA_KEY, rawData);
    } else {
      loadingProgress.value = 40;
    }
    
    // Build lookup maps
    buildLookupMaps(rawData);
    
    // Mark as ready
    dataReady.value = true;
    
    console.log(`Data loaded: ${data.cards.length} cards, ${data.factions.length} factions, ${data.armies.length} armies`);
    
  } catch (error) {
    console.error('Failed to initialize data:', error);
    loadingMessage.value = `Error: ${error.message}`;
  }
}

// Force refresh data from network
export async function refreshData() {
  try {
    loadingMessage.value = 'Refreshing data...';
    loadingProgress.value = 10;
    dataReady.value = false;
    
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch data: ${response.status}`);
    }
    
    const rawData = await response.json();
    await saveToDB(DATA_KEY, rawData);
    
    buildLookupMaps(rawData);
    dataReady.value = true;
    
  } catch (error) {
    console.error('Failed to refresh data:', error);
    loadingMessage.value = `Error: ${error.message}`;
  }
}

