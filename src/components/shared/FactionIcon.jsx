// Media path prefix - data has paths like /Media/Factions/...
// Actual files are in warmachine_data/Media/Media/...
// So we prepend './warmachine_data/Media' to get './warmachine_data/Media/Media/Factions/...'
const MEDIA_PREFIX = './warmachine_data/Media';

export function FactionIcon({ faction, size = 32, className = '' }) {
  if (!faction || !faction.iconColorPath) {
    return (
      <div 
        class={`faction-icon-placeholder ${className}`}
        style={{ 
          width: size, 
          height: size,
          background: faction?.hexColor || '#333',
          borderRadius: '50%'
        }}
      />
    );
  }
  
  // Convert path like /Media/Factions/... to ./warmachine_data/Media/Factions/...
  const iconPath = MEDIA_PREFIX + faction.iconColorPath;
  
  return (
    <img 
      src={iconPath}
      alt=""
      class={`faction-icon ${className}`}
      style={{ width: size, height: size }}
      loading="lazy"
      onError={(e) => {
        // Fallback to colored circle on error
        e.target.style.display = 'none';
        e.target.parentElement.innerHTML = `<div style="width:${size}px;height:${size}px;background:${faction.hexColor || '#333'};border-radius:50%"></div>`;
      }}
    />
  );
}

export function ArmyIcon({ army, size = 32, className = '' }) {
  if (!army || !army.iconColorPath) {
    return (
      <div 
        class={`army-icon-placeholder ${className}`}
        style={{ width: size, height: size, background: '#333', borderRadius: '50%' }}
      />
    );
  }
  
  const iconPath = MEDIA_PREFIX + army.iconColorPath;
  
  return (
    <img 
      src={iconPath}
      alt=""
      class={`army-icon ${className}`}
      style={{ width: size, height: size }}
      loading="lazy"
    />
  );
}

export function PortraitImage({ card, size = 64, className = '' }) {
  if (!card || !card.portraitPath) {
    return (
      <div 
        class={`portrait-placeholder ${className}`}
        style={{ 
          width: size, 
          height: size,
          background: 'var(--bg-tertiary)',
          borderRadius: 'var(--border-radius)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.75rem'
        }}
      >
        No Image
      </div>
    );
  }
  
  const imagePath = MEDIA_PREFIX + card.portraitPath;
  
  return (
    <img 
      src={imagePath}
      alt=""
      class={`portrait-image ${className}`}
      style={{ 
        width: size, 
        height: size, 
        objectFit: 'cover',
        borderRadius: 'var(--border-radius)'
      }}
      loading="lazy"
    />
  );
}

