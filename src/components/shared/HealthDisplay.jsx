import { useMemo } from 'preact/hooks';
import { getName } from '../../data.js';

// =============================================================================
// Health Display Component
// Shows health visualization based on healthType
// =============================================================================
export function HealthDisplay({ card }) {
  if (!card || !card.healthType || card.healthType === 'None' || card.healthType === "Don't Display") {
    return null;
  }
  
  const healthType = card.healthType;
  const value1 = card.healthValue1;
  const value2 = card.healthValue2;
  const value3 = card.healthValue3;
  
  // Box type - simple health boxes
  if (healthType === 'Box' || healthType === 'Box Multi') {
    const total = parseInt(value1) || 0;
    return <BoxHealth total={total} />;
  }
  
  // Spiral type - Mind, Body, Spirit
  if (healthType === 'Spiral' || healthType === 'Spiral Large') {
    return (
      <SpiralHealth 
        mind={parseInt(value1) || 0}
        body={parseInt(value2) || 0}
        spirit={parseInt(value3) || 0}
      />
    );
  }
  
  // Web type - similar to spiral but different layout
  if (healthType === 'Web' || healthType === 'Web Large') {
    return (
      <WebHealth 
        value1={parseInt(value1) || 0}
        value2={parseInt(value2) || 0}
        value3={parseInt(value3) || 0}
      />
    );
  }
  
  // Grid type - warjack damage grid (CHLMR columns)
  if (healthType === 'Grid' || healthType === 'Grid Large') {
    return <GridHealth value1={value1} value2={value2} value3={value3} />;
  }
  
  // Default fallback
  return (
    <div class="health-display health-generic">
      <span class="health-type-label">{healthType}</span>
      {value1 && <span class="health-value">{value1}</span>}
    </div>
  );
}

// =============================================================================
// Box Health (simple hit points)
// =============================================================================
function BoxHealth({ total }) {
  if (total <= 0) return null;
  
  // Create rows of boxes (max 10 per row)
  const boxesPerRow = 10;
  const rows = Math.ceil(total / boxesPerRow);
  
  return (
    <div class="health-display health-box">
      <div class="health-header">
        <span class="health-icon">❤️</span>
        <span class="health-total">{total}</span>
      </div>
      <div class="health-boxes">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} class="health-box-cell" />
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Spiral Health (warbeast: Mind, Body, Spirit)
// =============================================================================
function SpiralHealth({ mind, body, spirit }) {
  const total = mind + body + spirit;
  if (total <= 0) return null;
  
  return (
    <div class="health-display health-spiral">
      <div class="health-header">
        <span class="health-icon">❤️</span>
        <span class="health-total">{total}</span>
      </div>
      <div class="spiral-sections">
        <SpiralSection label="Mind" value={mind} color="var(--spiral-mind)" />
        <SpiralSection label="Body" value={body} color="var(--spiral-body)" />
        <SpiralSection label="Spirit" value={spirit} color="var(--spiral-spirit)" />
      </div>
    </div>
  );
}

function SpiralSection({ label, value, color }) {
  return (
    <div class="spiral-section" style={{ '--section-color': color }}>
      <div class="spiral-label">{label}</div>
      <div class="spiral-boxes">
        {Array.from({ length: value }, (_, i) => (
          <div key={i} class="spiral-box" />
        ))}
      </div>
      <div class="spiral-count">{value}</div>
    </div>
  );
}

// =============================================================================
// Web Health (Infernals style)
// =============================================================================
function WebHealth({ value1, value2, value3 }) {
  const total = value1 + value2 + value3;
  if (total <= 0) return null;
  
  return (
    <div class="health-display health-web">
      <div class="health-header">
        <span class="health-icon">❤️</span>
        <span class="health-total">{total}</span>
      </div>
      <div class="web-sections">
        {value1 > 0 && <WebSection value={value1} tier={1} />}
        {value2 > 0 && <WebSection value={value2} tier={2} />}
        {value3 > 0 && <WebSection value={value3} tier={3} />}
      </div>
    </div>
  );
}

function WebSection({ value, tier }) {
  return (
    <div class="web-section" data-tier={tier}>
      <div class="web-boxes">
        {Array.from({ length: value }, (_, i) => (
          <div key={i} class="web-box" />
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Grid Health (warjack damage grid)
// =============================================================================
function GridHealth({ value1, value2, value3 }) {
  // Grid values are comma-separated column values
  // Standard warjack columns: Cortex, Head, Left, Movement, Right
  const columns = ['C', 'H', 'L', 'M', 'R'];
  
  // Parse the grid values (each row contains comma-separated column values)
  const parseRow = (rowStr) => {
    if (!rowStr || typeof rowStr !== 'string') return [];
    return rowStr.split(',').map(v => v.trim()).filter(v => v !== '');
  };
  
  const row1 = parseRow(value1);
  const row2 = parseRow(value2);
  const row3 = parseRow(value3);
  
  // If no valid data, just show the raw values
  if (row1.length === 0 && row2.length === 0 && row3.length === 0) {
    return (
      <div class="health-display health-grid-simple">
        <div class="health-header">
          <span class="health-icon">🔧</span>
          <span class="health-label">Damage Grid</span>
        </div>
        <div class="grid-columns">
          {columns.map(col => (
            <div key={col} class="grid-column">
              <div class="grid-column-label">{col}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div class="health-display health-grid">
      <div class="health-header">
        <span class="health-icon">🔧</span>
        <span class="health-label">Damage Grid</span>
      </div>
      <div class="grid-columns">
        {columns.map((col, i) => (
          <div key={col} class="grid-column">
            <div class="grid-column-label">{col}</div>
            <div class="grid-column-boxes">
              {row1[i] && <div class="grid-box" />}
              {row2[i] && <div class="grid-box" />}
              {row3[i] && <div class="grid-box" />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HealthDisplay;

