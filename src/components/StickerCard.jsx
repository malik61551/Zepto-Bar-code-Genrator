import React, { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { AlertCircle } from 'lucide-react';
import { isValidEAN13 } from '../utils/barcodeHelper';

export default function StickerCard({ 
  poNumber, 
  location, 
  eanBarcode, 
  productName, 
  serialIndex, 
  totalQuantity, 
  config, 
  logo,
  isBulk = false,
  consignmentNumber = "",
  invoiceNumber = "",
  sku = "",
  fsnNumber = "",
  quantity = ""
}) {
  const barcodeRef = useRef(null);
  const qrRef = useRef(null);
  const [renderError, setRenderError] = useState(false);

  const paddingVal = `${config.stickerPadding || 6}mm`;

  useEffect(() => {
    // 1. Generate EAN-13 Barcode if requested
    if (barcodeRef.current && (config.codeType === 'ean13' || config.codeType === 'both')) {
      try {
        setRenderError(false);
        const cleanEan = String(eanBarcode).trim().replace(/\s+/g, '');
        
        // EAN-13 requires exactly 13 digits (or 12 for auto)
        if (/^\d{13}$/.test(cleanEan) && isValidEAN13(cleanEan)) {
          JsBarcode(barcodeRef.current, cleanEan, {
            format: 'EAN13',
            width: config.codeType === 'both' ? 1.3 : 2.1, // Increased scale
            height: 52, // Increased height
            displayValue: false, 
            margin: 0
          });
        } else {
          // Attempt standard CODE128 as fallback if EAN format is not met
          JsBarcode(barcodeRef.current, cleanEan || "NO_BARCODE", {
            format: 'CODE128',
            width: config.codeType === 'both' ? 1.1 : 1.8, // Increased scale
            height: 52, // Increased height
            displayValue: false,
            margin: 0
          });
        }
      } catch (err) {
        console.warn("Barcode rendering failed: ", err);
        setRenderError(true);
      }
    }
  }, [eanBarcode, config.codeType]);

  useEffect(() => {
    // 2. Generate QR Code if requested
    if (qrRef.current && (config.codeType === 'qr' || config.codeType === 'both')) {
      const qrData = eanBarcode || `${poNumber}-${serialIndex}`;
      QRCode.toCanvas(qrRef.current, qrData, {
        width: 58,
        margin: 0,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      }, (err) => {
        if (err) console.error("QR Code rendering failed: ", err);
      });
    }
  }, [eanBarcode, poNumber, serialIndex, config.codeType]);

  return (
    <div 
      className="sticker-card" 
      style={{ 
        padding: paddingVal,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        boxSizing: 'border-box',
        backgroundColor: '#fff',
        color: '#000'
      }}
    >
      {/* Top Badge Layer */}
      <div className="sticker-header">
        <span className="location-badge" style={{ backgroundColor: '#10b981', color: '#fff' }}>
          {isBulk ? `Qty: ${quantity}` : (location || 'N/A')}
        </span>
        <span className="serial-badge" style={{ backgroundColor: '#2563eb', color: '#fff' }}>
          ({serialIndex}/{totalQuantity})
        </span>
      </div>

      {/* Logo Area (Displays if uploaded) */}
      {logo && (
        <div className="sticker-logo-area">
          <img src={logo} alt="Company Logo" />
        </div>
      )}

      {/* Code Area: Barcode, QR, or Both */}
      <div 
        className="sticker-barcode-area"
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '10px',
          flexDirection: config.codeType === 'both' ? 'row' : 'column',
          margin: logo ? '2px 0' : '6px 0'
        }}
      >
        {/* Render EAN-13 Barcode */}
        {(config.codeType === 'ean13' || config.codeType === 'both') && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {renderError ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#dc2626', fontSize: '10px' }}>
                <AlertCircle size={12} />
                <span>Invalid Barcode</span>
              </div>
            ) : (
              <svg ref={barcodeRef} className="sticker-barcode-svg" />
            )}
          </div>
        )}

        {/* Render QR Code */}
        {(config.codeType === 'qr' || config.codeType === 'both') && (
          <canvas ref={qrRef} className="sticker-qr-canvas" />
        )}
      </div>

      {/* Barcode Number Label */}
      {(config.codeType === 'ean13' || config.codeType === 'both') && (
        <div style={{ textAlign: 'center', fontSize: '12px', fontWeight: '700', letterSpacing: '1px', marginTop: '-4px' }}>
          {eanBarcode || 'EMPTY BARCODE'}
        </div>
      )}

      {/* Product Name or Bulk Metadata */}
      {isBulk ? (
        <div style={{
          fontSize: '11px',
          lineHeight: '1.4',
          color: '#000',
          margin: '4px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          borderTop: '1px solid #eee',
          borderBottom: '1px solid #eee',
          padding: '4px 0',
          fontFamily: 'var(--font-family)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '48%' }}>
              <strong>SKU:</strong> {sku || 'N/A'}
            </span>
            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '48%' }}>
              <strong>FSN:</strong> {fsnNumber || 'N/A'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '48%' }}>
              <strong>Inv:</strong> {invoiceNumber || 'N/A'}
            </span>
            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '48%' }}>
              <strong>Cons:</strong> {consignmentNumber || 'N/A'}
            </span>
          </div>
        </div>
      ) : (
        <div className="sticker-product-name" title={productName}>
          {productName || 'No Product Name Specified'}
        </div>
      )}

      {/* Bottom PO Line (Enlarged & Centered, Date removed) */}
      <div className="sticker-footer" style={{ display: 'flex', justifyContent: 'center', width: '100%', borderTop: '1px solid #eee', paddingTop: '6px', marginTop: '4px' }}>
        <span className="sticker-po-label" style={{ fontSize: '14px', fontWeight: '700', color: '#000', textAlign: 'center' }}>
          PO: {poNumber || 'N/A'}
        </span>
      </div>
    </div>
  );
}
