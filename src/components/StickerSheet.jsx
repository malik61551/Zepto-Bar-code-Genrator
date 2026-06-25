import React from 'react';
import StickerCard from './StickerCard';

export default function StickerSheet({ stickers, config, logo }) {
  const { cols = 2, rows = 4, pagePadding = 10, gap = 4 } = config;
  
  // Total cells required to fill this page's grid
  const totalCells = cols * rows;
  
  // Create an array of length totalCells. Populate with stickers, fill rest with nulls.
  const gridCells = Array.from({ length: totalCells }, (_, i) => stickers[i] || null);

  return (
    <div 
      className="a4-sheet" 
      style={{ 
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        gap: `${gap}mm`,
        padding: `${pagePadding}mm`,
        width: '210mm',
        height: '297mm',
        boxSizing: 'border-box',
        backgroundColor: '#ffffff',
        pageBreakAfter: 'always',
        pageBreakInside: 'avoid',
        overflow: 'hidden'
      }}
    >
      {gridCells.map((sticker, idx) => {
        if (sticker) {
          return (
            <StickerCard 
              key={sticker.uniqueId || idx}
              poNumber={sticker.poNumber}
              location={sticker.location}
              eanBarcode={sticker.eanBarcode}
              productName={sticker.productName}
              serialIndex={sticker.serialIndex}
              totalQuantity={sticker.totalQuantity}
              config={config}
              logo={logo}
              isBulk={sticker.isBulk}
              consignmentNumber={sticker.consignmentNumber}
              invoiceNumber={sticker.invoiceNumber}
              sku={sticker.sku}
              fsnNumber={sticker.fsnNumber}
              quantity={sticker.quantity}
            />
          );
        } else {
          // Render a blank invisible cell to preserve grid alignment
          return (
            <div 
              key={`empty-${idx}`} 
              className="sticker-card empty" 
              style={{ 
                border: '1px dashed #eee',
                backgroundColor: 'transparent',
                visibility: 'hidden'
              }} 
            />
          );
        }
      })}
    </div>
  );
}
