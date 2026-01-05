import { useMemo } from 'preact/hooks';
import { updateMatchCardHealth } from '../../store.js';

// =============================================================================
// Health Tracker Component
// =============================================================================
export function HealthTracker({ card, matchCard, matchId }) {
  const healthType = card.healthType;
  
  if (!healthType || healthType === 'None' || healthType === "Don't Display") {
    return <p class="text-muted">No health tracking</p>;
  }
  
  // Simple box health
  if (healthType === 'Box') {
    return (
      <BoxHealth 
        card={card} 
        matchCard={matchCard} 
        matchId={matchId}
      />
    );
  }
  
  // Grid-based health (warjacks, etc.)
  if (healthType === 'Grid' || healthType === 'Grid Large') {
    return (
      <GridHealth 
        card={card} 
        matchCard={matchCard} 
        matchId={matchId}
        isLarge={healthType === 'Grid Large'}
      />
    );
  }
  
  // Spiral health (warbeasts)
  if (healthType === 'Spiral' || healthType === 'Spiral Large') {
    return (
      <SpiralHealth 
        card={card} 
        matchCard={matchCard} 
        matchId={matchId}
      />
    );
  }
  
  // Web health (Infernals)
  if (healthType === 'Web' || healthType === 'Web Large') {
    return (
      <WebHealth 
        card={card} 
        matchCard={matchCard} 
        matchId={matchId}
      />
    );
  }
  
  // Grunt health (units)
  if (healthType === 'Grunt') {
    return (
      <GruntHealth 
        card={card} 
        matchCard={matchCard} 
        matchId={matchId}
      />
    );
  }
  
  // Box Multi (multiple models like dragoons)
  if (healthType === 'Box Multi') {
    return (
      <BoxMultiHealth 
        card={card} 
        matchCard={matchCard} 
        matchId={matchId}
      />
    );
  }
  
  return <p class="text-muted">Health type: {healthType}</p>;
}

// =============================================================================
// Box Health (Simple damage boxes)
// =============================================================================
function BoxHealth({ card, matchCard, matchId }) {
  const maxHealth = parseInt(card.healthValue1) || 0;
  
  const handleToggle = (index) => {
    const key = `box_${index}`;
    const current = matchCard.healthBoxes?.[key] || false;
    updateMatchCardHealth(matchId, matchCard.forceCardId, { [key]: !current });
  };
  
  const boxes = [];
  for (let i = 0; i < maxHealth; i++) {
    const key = `box_${i}`;
    const isDamaged = matchCard.healthBoxes?.[key] === true;
    boxes.push(
      <button
        key={i}
        class={`health-box ${isDamaged ? 'damaged' : ''}`}
        onClick={() => handleToggle(i)}
        aria-label={`Health box ${i + 1}, ${isDamaged ? 'damaged' : 'healthy'}`}
      />
    );
  }
  
  const damageTaken = Object.values(matchCard.healthBoxes || {}).filter(v => v === true).length;
  
  return (
    <div class="box-health">
      <div class="health-boxes">{boxes}</div>
      <div class="health-summary">
        <span>{maxHealth - damageTaken} / {maxHealth}</span>
        <button 
          class="btn btn-secondary btn-sm"
          onClick={() => {
            // Reset all boxes
            const reset = {};
            for (let i = 0; i < maxHealth; i++) {
              reset[`box_${i}`] = false;
            }
            updateMatchCardHealth(matchId, matchCard.forceCardId, reset);
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

// =============================================================================
// Grid Health (6x6 or 6x12 grid for warjacks)
// =============================================================================
function GridHealth({ card, matchCard, matchId, isLarge }) {
  const cols = 6;
  const rows = isLarge ? 12 : 6;
  
  // Parse health values into grid
  const grid = useMemo(() => {
    const result = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      const healthValueKey = `healthValue${(r % 6) + 1}`;
      const healthValue = card[healthValueKey] || '';
      const cells = healthValue.split(',');
      
      const offset = isLarge && r >= 6 ? 6 : 0;
      
      for (let c = 0; c < cols; c++) {
        const cellValue = cells[c + offset]?.trim() || '-';
        row.push({
          row: r,
          col: c,
          system: cellValue === '-' ? null : cellValue,
          key: `grid_${r}_${c}`
        });
      }
      result.push(row);
    }
    return result;
  }, [card, isLarge]);
  
  const handleToggle = (key) => {
    const current = matchCard.healthBoxes?.[key] || false;
    updateMatchCardHealth(matchId, matchCard.forceCardId, { [key]: !current });
  };
  
  // Get unique systems for legend
  const systems = useMemo(() => {
    const set = new Set();
    grid.forEach(row => {
      row.forEach(cell => {
        if (cell.system) set.add(cell.system);
      });
    });
    return Array.from(set).sort();
  }, [grid]);
  
  return (
    <div class="grid-health">
      <div class="grid-legend">
        {systems.map(sys => (
          <span key={sys} class="grid-system-badge" data-system={sys}>{sys}</span>
        ))}
      </div>
      <div class="health-grid" style={{ '--cols': cols }}>
        {grid.map((row, ri) => 
          row.map((cell, ci) => {
            if (!cell.system) {
              return <div key={cell.key} class="grid-cell empty" />;
            }
            
            const isDamaged = matchCard.healthBoxes?.[cell.key] === true;
            
            return (
              <button
                key={cell.key}
                class={`grid-cell ${isDamaged ? 'damaged' : ''}`}
                data-system={cell.system}
                onClick={() => handleToggle(cell.key)}
                title={cell.system}
              >
                {cell.system}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Spiral Health (Warbeasts - Mind/Body/Spirit)
// =============================================================================
function SpiralHealth({ card, matchCard, matchId }) {
  // Spiral has 6 branches with M/B/S pattern
  // Each branch has varying numbers of boxes
  const branches = useMemo(() => {
    const result = [];
    for (let i = 1; i <= 6; i++) {
      const healthValue = card[`healthValue${i}`] || '';
      const count = parseInt(healthValue) || 0;
      // Alternate M, B, S pattern
      const aspect = ['M', 'B', 'S'][(i - 1) % 3];
      result.push({
        index: i,
        aspect,
        count,
        boxes: Array.from({ length: count }, (_, j) => ({
          key: `spiral_${i}_${j}`,
          aspect
        }))
      });
    }
    return result;
  }, [card]);
  
  const handleToggle = (key) => {
    const current = matchCard.healthBoxes?.[key] || false;
    updateMatchCardHealth(matchId, matchCard.forceCardId, { [key]: !current });
  };
  
  // Count remaining by aspect
  const remaining = useMemo(() => {
    const counts = { M: 0, B: 0, S: 0 };
    branches.forEach(branch => {
      branch.boxes.forEach(box => {
        if (!matchCard.healthBoxes?.[box.key]) {
          counts[branch.aspect]++;
        }
      });
    });
    return counts;
  }, [branches, matchCard.healthBoxes]);
  
  return (
    <div class="spiral-health">
      <div class="spiral-aspects">
        <span class="aspect-badge mind">Mind: {remaining.M}</span>
        <span class="aspect-badge body">Body: {remaining.B}</span>
        <span class="aspect-badge spirit">Spirit: {remaining.S}</span>
      </div>
      
      <div class="spiral-branches">
        {branches.map(branch => (
          <div key={branch.index} class="spiral-branch" data-aspect={branch.aspect}>
            <span class="branch-label">{branch.aspect}</span>
            <div class="branch-boxes">
              {branch.boxes.map(box => {
                const isDamaged = matchCard.healthBoxes?.[box.key] === true;
                return (
                  <button
                    key={box.key}
                    class={`spiral-box ${isDamaged ? 'damaged' : ''}`}
                    data-aspect={box.aspect}
                    onClick={() => handleToggle(box.key)}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Web Health (Infernals - Outer/Middle/Inner)
// =============================================================================
function WebHealth({ card, matchCard, matchId }) {
  // Web has concentric rings: Outer, Middle, Inner
  const rings = useMemo(() => {
    return [
      { name: 'Outer', key: 'O', count: parseInt(card.healthValue1) || 0 },
      { name: 'Middle', key: 'M', count: parseInt(card.healthValue2) || 0 },
      { name: 'Inner', key: 'I', count: parseInt(card.healthValue3) || 0 }
    ].map(ring => ({
      ...ring,
      boxes: Array.from({ length: ring.count }, (_, i) => ({
        key: `web_${ring.key}_${i}`
      }))
    }));
  }, [card]);
  
  const handleToggle = (key) => {
    const current = matchCard.healthBoxes?.[key] || false;
    updateMatchCardHealth(matchId, matchCard.forceCardId, { [key]: !current });
  };
  
  return (
    <div class="web-health">
      {rings.map(ring => (
        <div key={ring.key} class="web-ring">
          <span class="ring-label">{ring.name}</span>
          <div class="ring-boxes">
            {ring.boxes.map(box => {
              const isDamaged = matchCard.healthBoxes?.[box.key] === true;
              return (
                <button
                  key={box.key}
                  class={`web-box ${isDamaged ? 'damaged' : ''}`}
                  onClick={() => handleToggle(box.key)}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// Grunt Health (Unit models - simple count)
// =============================================================================
function GruntHealth({ card, matchCard, matchId }) {
  const count = parseInt(card.healthValue1) || 0;
  
  const handleToggle = (index) => {
    const key = `grunt_${index}`;
    const current = matchCard.healthBoxes?.[key] || false;
    updateMatchCardHealth(matchId, matchCard.forceCardId, { [key]: !current });
  };
  
  const grunts = [];
  for (let i = 0; i < count; i++) {
    const key = `grunt_${i}`;
    const isDead = matchCard.healthBoxes?.[key] === true;
    grunts.push(
      <button
        key={i}
        class={`grunt-model ${isDead ? 'dead' : ''}`}
        onClick={() => handleToggle(i)}
        aria-label={`Model ${i + 1}, ${isDead ? 'destroyed' : 'alive'}`}
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="8" r="4" />
          <path d="M12 14c-4 0-8 2-8 4v2h16v-2c0-2-4-4-8-4z" />
        </svg>
      </button>
    );
  }
  
  const alive = count - Object.values(matchCard.healthBoxes || {}).filter(v => v === true).length;
  
  return (
    <div class="grunt-health">
      <div class="grunt-models">{grunts}</div>
      <div class="grunt-summary">{alive} / {count} models alive</div>
    </div>
  );
}

// =============================================================================
// Box Multi Health (Multiple health tracks)
// =============================================================================
function BoxMultiHealth({ card, matchCard, matchId }) {
  const tracks = [];
  
  // Check each health value slot
  for (let i = 1; i <= 8; i++) {
    const value = parseInt(card[`healthValue${i}`]) || 0;
    const name = card[`healthName${i}`]?.[0] || `Track ${i}`;
    if (value > 0) {
      tracks.push({ index: i, name, count: value });
    }
  }
  
  if (tracks.length === 0) {
    return <p class="text-muted">No health data</p>;
  }
  
  const handleToggle = (trackIndex, boxIndex) => {
    const key = `multi_${trackIndex}_${boxIndex}`;
    const current = matchCard.healthBoxes?.[key] || false;
    updateMatchCardHealth(matchId, matchCard.forceCardId, { [key]: !current });
  };
  
  return (
    <div class="multi-health">
      {tracks.map(track => (
        <div key={track.index} class="multi-track">
          <span class="track-label">{track.name}</span>
          <div class="track-boxes">
            {Array.from({ length: track.count }, (_, i) => {
              const key = `multi_${track.index}_${i}`;
              const isDamaged = matchCard.healthBoxes?.[key] === true;
              return (
                <button
                  key={i}
                  class={`health-box ${isDamaged ? 'damaged' : ''}`}
                  onClick={() => handleToggle(track.index, i)}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

