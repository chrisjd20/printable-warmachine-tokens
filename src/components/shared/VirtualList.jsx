import { useRef, useState, useEffect, useCallback } from 'preact/hooks';

/**
 * Simple virtual list for rendering large lists efficiently
 */
export function VirtualList({ 
  items, 
  itemHeight = 80, 
  overscan = 5,
  renderItem,
  className = '',
  emptyMessage = 'No items found'
}) {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };
    
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });
    
    container.addEventListener('scroll', handleScroll, { passive: true });
    resizeObserver.observe(container);
    
    // Initial height
    setContainerHeight(container.clientHeight);
    
    return () => {
      container.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
    };
  }, []);
  
  if (!items || items.length === 0) {
    return (
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <p>{emptyMessage}</p>
      </div>
    );
  }
  
  const totalHeight = items.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(containerHeight / itemHeight) + (overscan * 2);
  const endIndex = Math.min(items.length, startIndex + visibleCount);
  
  const visibleItems = [];
  for (let i = startIndex; i < endIndex; i++) {
    visibleItems.push({
      item: items[i],
      index: i,
      style: {
        position: 'absolute',
        top: i * itemHeight,
        left: 0,
        right: 0,
        height: itemHeight
      }
    });
  }
  
  return (
    <div 
      ref={containerRef}
      class={`virtual-list ${className}`}
      style={{ overflow: 'auto', flex: 1 }}
    >
      <div style={{ position: 'relative', height: totalHeight }}>
        {visibleItems.map(({ item, index, style }) => (
          <div key={item.guidStr || index} style={style}>
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Simple windowed grid for card thumbnails
 */
export function VirtualGrid({
  items,
  itemHeight = 120,
  columns = 2,
  gap = 12,
  overscan = 2,
  renderItem,
  className = '',
  emptyMessage = 'No items found'
}) {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };
    
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
        setContainerWidth(entry.contentRect.width);
      }
    });
    
    container.addEventListener('scroll', handleScroll, { passive: true });
    resizeObserver.observe(container);
    
    setContainerHeight(container.clientHeight);
    setContainerWidth(container.clientWidth);
    
    return () => {
      container.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
    };
  }, []);
  
  if (!items || items.length === 0) {
    return (
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <p>{emptyMessage}</p>
      </div>
    );
  }
  
  const rowCount = Math.ceil(items.length / columns);
  const totalHeight = rowCount * (itemHeight + gap);
  const rowHeight = itemHeight + gap;
  
  const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleRows = Math.ceil(containerHeight / rowHeight) + (overscan * 2);
  const endRow = Math.min(rowCount, startRow + visibleRows);
  
  const itemWidth = (containerWidth - (gap * (columns + 1))) / columns;
  
  const visibleItems = [];
  for (let row = startRow; row < endRow; row++) {
    for (let col = 0; col < columns; col++) {
      const index = row * columns + col;
      if (index >= items.length) break;
      
      visibleItems.push({
        item: items[index],
        index,
        style: {
          position: 'absolute',
          top: row * rowHeight + gap,
          left: col * (itemWidth + gap) + gap,
          width: itemWidth,
          height: itemHeight
        }
      });
    }
  }
  
  return (
    <div 
      ref={containerRef}
      class={`virtual-grid ${className}`}
      style={{ overflow: 'auto', flex: 1 }}
    >
      <div style={{ position: 'relative', height: totalHeight }}>
        {visibleItems.map(({ item, index, style }) => (
          <div key={item.guidStr || index} style={style}>
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    </div>
  );
}

