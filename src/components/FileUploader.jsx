import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Image as ImageIcon, AlertTriangle, CheckCircle, Trash2, HelpCircle } from 'lucide-react';
import { parseStickerFile } from '../utils/dataParser';
import { downloadExcelTemplate, downloadCSVTemplate } from '../utils/templateDownloader';

export default function FileUploader({ onDataLoaded, logo, onLogoChange, warnings, activeFile }) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) {
      await processFile(file);
    }
  };

  const processFile = async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setError("Unsupported file format. Please upload an Excel (.xlsx/.xls) or CSV file.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await parseStickerFile(file);
      onDataLoaded({
        fileName: file.name,
        data: result.data,
        warnings: result.warnings,
        summary: result.summary
      });
    } catch (err) {
      setError(err.message || "Failed to parse file.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onLogoChange(event.target.result); // Base64 representation
      };
      reader.readAsDataURL(file);
    }
  };

  const clearLogo = () => {
    onLogoChange(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const triggerLogoInput = () => {
    if (logoInputRef.current) logoInputRef.current.click();
  };

  return (
    <div className="uploader-section" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
      
      {/* File Upload Zone & Logo Upload */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel-header" style={{ marginBottom: '0.5rem' }}>
          <h2>1. Data Source & Logo</h2>
        </div>

        {/* Drag and Drop Sheet */}
        <div 
          className={`upload-zone ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerFileInput}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            accept=".xlsx, .xls, .csv" 
            style={{ display: 'none' }} 
          />
          <FileSpreadsheet size={40} className="upload-icon" />
          {loading ? (
            <p style={{ fontWeight: '500' }}>Processing file, please wait...</p>
          ) : (
            <>
              <p style={{ fontWeight: '500' }}>
                {activeFile ? `Active File: ${activeFile}` : 'Drag & Drop your Excel/CSV here'}
              </p>
              <span className="upload-hint">or click to browse from your device</span>
            </>
          )}
        </div>

        {error && (
          <div className="validation-item error" style={{ margin: '0' }}>
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Logo Upload Widget */}
        <div className="logo-upload-container" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
          <div className="logo-preview-box">
            {logo ? (
              <img src={logo} alt="Company Logo" />
            ) : (
              <ImageIcon size={28} style={{ color: 'var(--text-secondary)' }} />
            )}
          </div>
          <div style={{ flexGrow: 1 }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.25rem', fontFamily: 'var(--font-title)' }}>Company Logo Overlay</h4>
            <p className="upload-hint" style={{ marginBottom: '0.75rem' }}>Upload PNG/JPG logo to appear on stickers.</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={triggerLogoInput} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                Select Image
              </button>
              {logo && (
                <button className="btn btn-danger btn-sm" onClick={clearLogo} style={{ padding: '0.5rem', display: 'flex', alignItems: 'center' }}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            <input 
              type="file" 
              ref={logoInputRef} 
              onChange={handleLogoUpload} 
              accept="image/*" 
              style={{ display: 'none' }} 
            />
          </div>
        </div>

        {/* Excel Templates Helper */}
        <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <p style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            <HelpCircle size={16} /> Required File Columns:
          </p>
          <code style={{ display: 'block', backgroundColor: 'var(--bg-primary)', padding: '0.5rem', borderRadius: '4px', color: 'var(--accent-color)', fontFamily: 'monospace', marginBottom: '0.75rem' }}>
            PO Number | Box Quantity | Location | EAN Barcode | Product Name
          </code>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button 
              type="button"
              className="btn btn-primary btn-sm" 
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: '#10b981', color: '#fff', border: 'none' }}
              onClick={(e) => { e.stopPropagation(); downloadExcelTemplate(); }}
            >
              Download Excel Template (Recommended)
            </button>
            <button 
              type="button"
              className="btn btn-secondary btn-sm" 
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              onClick={(e) => { e.stopPropagation(); downloadCSVTemplate(); }}
            >
              Download CSV Template
            </button>
          </div>
        </div>
      </div>

      {/* Live Data Validation Status */}
      <div className="glass-panel" style={{ height: '100%', minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
        <div className="panel-header" style={{ marginBottom: '0.5rem' }}>
          <h2>2. Data Validation Log</h2>
        </div>

        {!activeFile ? (
          <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', flexDirection: 'column', gap: '0.5rem' }}>
            <CheckCircle size={36} style={{ opacity: 0.3 }} />
            <p>Upload a file to run real-time validations.</p>
          </div>
        ) : (
          <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
            
            {/* Summary Tag */}
            <div style={{ display: 'flex', gap: '1rem' }}>
              <span className={`validation-item ${warnings.length > 0 ? 'warning' : 'success'}`} style={{ margin: '0', padding: '0.5rem 1rem', width: '100%', display: 'flex', justifyContent: 'center', fontWeight: '600' }}>
                {warnings.length > 0 ? (
                  <>
                    <AlertTriangle size={18} style={{ marginRight: '6px' }} />
                    {warnings.length} Warnings Found
                  </>
                ) : (
                  <>
                    <CheckCircle size={18} style={{ marginRight: '6px' }} />
                    Data is 100% Valid! Ready to Print.
                  </>
                )}
              </span>
            </div>

            {/* List of Warning messages */}
            {warnings.length > 0 ? (
              <ul className="validation-list" style={{ flexGrow: 1 }}>
                {warnings.map((warn, index) => (
                  <li key={index} className="validation-item warning">
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{warn}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-secondary)', gap: '0.5rem' }}>
                <CheckCircle size={32} className="text-emerald-500" style={{ color: 'var(--success)' }} />
                <p style={{ fontSize: '0.9rem' }}>All rows successfully parsed with no critical errors!</p>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
