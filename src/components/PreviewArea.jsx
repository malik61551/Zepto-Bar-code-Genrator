import React, { useState, useMemo } from 'react';
import { Search, Printer, FileDown, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Eye, RefreshCw } from 'lucide-react';
import StickerSheet from './StickerSheet';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export default function PreviewArea({ data, config, logo, isAdmin = false, onReset }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(75); // percentage
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllPages, setShowAllPages] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  // 1. Generate individual stickers based on Box Quantity
  const allStickers = useMemo(() => {
    const stickers = [];
    data.forEach(row => {
      const qty = row.boxQuantity || 1;
      for (let i = 1; i <= qty; i++) {
        stickers.push({
          ...row,
          serialIndex: i,
          totalQuantity: qty,
          uniqueId: `${row.id}-sticker-${i}`
        });
      }
    });
    return stickers;
  }, [data]);

  // 2. Filter stickers based on Search Bar Query
  const filteredStickers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return allStickers;
    
    return allStickers.filter(sticker => {
      return (
        sticker.poNumber.toLowerCase().includes(query) ||
        sticker.eanBarcode.toLowerCase().includes(query) ||
        sticker.productName.toLowerCase().includes(query) ||
        (sticker.location && sticker.location.toLowerCase().includes(query))
      );
    });
  }, [allStickers, searchQuery]);

  // 3. Paginate stickers into sheets based on grid config (cols * rows)
  const stickersPerSheet = config.cols * config.rows;
  const sheets = useMemo(() => {
    const pages = [];
    for (let i = 0; i < filteredStickers.length; i += stickersPerSheet) {
      pages.push(filteredStickers.slice(i, i + stickersPerSheet));
    }
    return pages;
  }, [filteredStickers, stickersPerSheet]);

  const totalPages = sheets.length;

  // Adjust current page if it exceeds bounds
  React.useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const handleZoomIn = () => setZoom(z => Math.min(z + 10, 150));
  const handleZoomOut = () => setZoom(z => Math.max(z - 10, 30));
  const handleZoomReset = () => setZoom(75);

  const triggerResetIfUser = () => {
    if (!isAdmin && onReset) {
      setTimeout(() => {
        onReset();
      }, 2000);
    }
  };

  const handlePrint = (singlePage = false) => {
    if (singlePage) {
      // Create a temporary stylesheet to hide all other sheets
      const style = document.createElement('style');
      style.innerHTML = `
        @media print {
          .a4-sheet {
            display: none !important;
          }
          .a4-sheet.print-active-page {
            display: grid !important;
          }
        }
      `;
      document.head.appendChild(style);
      
      const sheetElements = document.querySelectorAll('.print-container .a4-sheet');
      if (sheetElements[currentPage - 1]) {
        sheetElements[currentPage - 1].classList.add('print-active-page');
      }

      window.print();

      // Clean up
      if (sheetElements[currentPage - 1]) {
        sheetElements[currentPage - 1].classList.remove('print-active-page');
      }
      style.remove();
    } else {
      window.print();
    }
    triggerResetIfUser();
  };

  const handleExportPDF = async () => {
    if (sheets.length === 0) return;
    setExportingPdf(true);
    
    try {
      // 1. Create a PDF document
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // 2. Select sheets from print container which are full scale 1:1
      const sheetElements = document.querySelectorAll('.print-container .a4-sheet');
      
      for (let i = 0; i < sheetElements.length; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        
        const sheet = sheetElements[i];
        
        // Render sheet to canvas
        const canvas = await html2canvas(sheet, {
          scale: 2, // 2x density for crisp barcode rendering in PDF
          useCORS: true,
          logging: false
        });
        
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
      }

      pdf.save(`PO-Barcode-Labels-${new Date().toISOString().split('T')[0]}.pdf`);
      triggerResetIfUser();
    } catch (err) {
      alert("Error generating PDF: " + err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="preview-section" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Controls Bar */}
      <div className="glass-panel no-print" style={{ padding: '1.25rem 2rem' }}>
        <div className="controls-header">
          
          {/* Search Input */}
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search by PO, Barcode, Product, Location..."
              className="form-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Toggle All vs Single Page */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className={`btn btn-secondary ${showAllPages ? 'btn-primary' : ''}`}
              onClick={() => setShowAllPages(true)}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
            >
              Show All ({totalPages} Pages)
            </button>
            <button 
              className={`btn btn-secondary ${!showAllPages ? 'btn-primary' : ''}`}
              onClick={() => setShowAllPages(false)}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
            >
              Page-by-Page
            </button>
          </div>

          {/* Zoom controls */}
          <div className="zoom-controls">
            <button className="btn btn-secondary btn-sm" onClick={handleZoomOut} style={{ padding: '4px' }} title="Zoom Out">
              <ZoomOut size={16} />
            </button>
            <span className="zoom-value" onClick={handleZoomReset} style={{ cursor: 'pointer' }} title="Reset Zoom">
              {zoom}%
            </span>
            <button className="btn btn-secondary btn-sm" onClick={handleZoomIn} style={{ padding: '4px' }} title="Zoom In">
              <ZoomIn size={16} />
            </button>
          </div>

          {/* Export Actions */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => handlePrint(!showAllPages)} 
              disabled={totalPages === 0}
            >
              <Printer size={18} /> Print {!showAllPages ? 'Current' : 'All'}
            </button>
            <button 
              className="btn btn-primary" 
              onClick={handleExportPDF} 
              disabled={totalPages === 0 || exportingPdf}
            >
              {exportingPdf ? (
                <>
                  <RefreshCw size={18} className="animate-spin" /> Generating...
                </>
              ) : (
                <>
                  <FileDown size={18} /> Export PDF
                </>
              )}
            </button>
          </div>

        </div>

        {/* Page Nav for Single Page view */}
        {!showAllPages && totalPages > 1 && (
          <div className="pagination-controls" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(c => Math.max(c - 1, 1))}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <span style={{ fontWeight: '500', fontSize: '0.9rem' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(c => Math.min(c + 1, totalPages))}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Main Preview Stage */}
      {totalPages === 0 ? (
        <div className="glass-panel text-center no-print" style={{ padding: '4rem 2rem' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No stickers matching the search query or data is empty.</p>
        </div>
      ) : (
        <div className="preview-stage no-print">
          <div 
            className="zoom-wrapper" 
            style={{ 
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
              width: '210mm',
              height: showAllPages ? 'auto' : '297mm',
              marginBottom: showAllPages ? `${(297 * (zoom / 100) - 297)}mm` : '0px'
            }}
          >
            {showAllPages ? (
              sheets.map((sheetStickers, idx) => (
                <StickerSheet 
                  key={idx}
                  stickers={sheetStickers}
                  config={config}
                  logo={logo}
                />
              ))
            ) : (
              sheets[currentPage - 1] && (
                <StickerSheet 
                  stickers={sheets[currentPage - 1]}
                  config={config}
                  logo={logo}
                />
              )
            )}
          </div>
        </div>
      )}

      {/* 
        ====================================================
        HIDDEN PRINT CONTAINER FOR window.print() FUNCTIONALITY
        ====================================================
        This container is hidden in the web browser view but visible 
        to print engines. It runs at standard 1:1 scale (100% size).
      */}
      <div className="print-container">
        {sheets.map((sheetStickers, idx) => (
          <StickerSheet 
            key={idx}
            stickers={sheetStickers}
            config={config}
            logo={logo}
          />
        ))}
      </div>

    </div>
  );
}
