import { useMemo } from 'preact/hooks';
import { 
  getName,
  getArmy,
  getMatchType,
  getCard,
  getCardType
} from '../../data.js';

// =============================================================================
// Force Validation Component
// =============================================================================
export function ForceValidation({ force }) {
  const errors = useMemo(() => validateForce(force), [force]);
  
  if (errors.length === 0) {
    return (
      <div class="validation-bar valid">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>List is valid</span>
      </div>
    );
  }
  
  return (
    <div class="validation-bar invalid">
      <div class="validation-header">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span>{errors.length} issue{errors.length > 1 ? 's' : ''}</span>
      </div>
      <ul class="validation-errors">
        {errors.map((error, i) => (
          <li key={i} class={`validation-error ${error.severity}`}>
            {error.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

// =============================================================================
// Validation Logic (ported from C# ForceData.cs)
// =============================================================================
function validateForce(force) {
  const errors = [];
  const army = getArmy(force.armyId);
  const matchType = getMatchType(force.matchTypeId);
  
  if (!army || !matchType) {
    errors.push({ message: 'Invalid army or match type', severity: 'error' });
    return errors;
  }
  
  // Get cards data
  const forceCards = force.forceCards.map(fc => ({
    ...fc,
    card: getCard(fc.cardGuid),
    cardType: getCard(fc.cardGuid) ? getCardType(getCard(fc.cardGuid).cardTypeId) : null
  })).filter(fc => fc.card);
  
  // Calculate total points
  let totalPoints = 0;
  forceCards.forEach(fc => {
    totalPoints += parseInt(fc.card.pointCost) || 0;
  });
  
  // 1. Point Limit Validation
  if (totalPoints > matchType.points) {
    errors.push({
      message: `Over point limit (${totalPoints}/${matchType.points})`,
      severity: 'error'
    });
  }
  
  // 2. Leader Validation
  const leaderCount = forceCards.filter(fc => 
    fc.cardType?.battlegroupController === true
  ).length;
  
  if (leaderCount !== matchType.leaders) {
    errors.push({
      message: `Need ${matchType.leaders} leader(s), have ${leaderCount}`,
      severity: 'error'
    });
  }
  
  // 3. Battlegroup Validation
  const bgMemberCount = forceCards.filter(fc => 
    fc.cardType?.battlegroupMember === true
  ).length;
  
  if (bgMemberCount < matchType.minBg) {
    errors.push({
      message: `Need at least ${matchType.minBg} battlegroup member(s)`,
      severity: 'warning'
    });
  }
  
  // 4. Field Allowance Validation
  const cardCounts = {};
  forceCards.forEach(fc => {
    const guid = fc.card.guidStr;
    cardCounts[guid] = (cardCounts[guid] || 0) + 1;
  });
  
  for (const [guid, count] of Object.entries(cardCounts)) {
    const card = getCard(guid);
    if (!card) continue;
    
    // C = Character (FA 1)
    const fa = card.fieldAllowance === 'C' ? 1 : parseInt(card.fieldAllowance) || 99;
    
    if (count > fa) {
      errors.push({
        message: `${getName(card.name)} exceeds field allowance (${count}/${fa})`,
        severity: 'error'
      });
    }
  }
  
  // 5. Command Cards Validation
  const commandCardCount = force.commandCardIds?.length || 0;
  const requiredCommandCards = matchType.commandCardCount || 0;
  
  if (requiredCommandCards > 0 && commandCardCount !== requiredCommandCards) {
    errors.push({
      message: `Need ${requiredCommandCards} command card(s), have ${commandCardCount}`,
      severity: 'warning'
    });
  }
  
  // 6. Character Alt Validation (no duplicate characters)
  const characterCards = forceCards.filter(fc => fc.card.fieldAllowance === 'C');
  const seenCharacterAlts = new Set();
  
  characterCards.forEach(fc => {
    const altIds = fc.card.characterAltIds || [];
    
    // Check if this card or any of its alts are already in the force
    if (seenCharacterAlts.has(fc.card.guidStr)) {
      errors.push({
        message: `Duplicate character: ${getName(fc.card.name)}`,
        severity: 'error'
      });
    }
    
    // Mark this card and its alts as seen
    seenCharacterAlts.add(fc.card.guidStr);
    altIds.forEach(altId => seenCharacterAlts.add(altId));
  });
  
  return errors;
}

