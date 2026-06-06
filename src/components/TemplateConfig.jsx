import React, { useState } from 'react';
import { Settings, Save, Trash2, Layout, Sliders, Eye } from 'lucide-react';

const PRESETS = [
  {
    id: 'a4_2x4',
    name: 'Standard A4 (2x4) - 8 Labels',
    cols: 2,
    rows: 4,
    pagePadding: 10,
    gap: 4,
    stickerPadding: 6,
    codeType: 'ean13'
  },
  {
    id: 'a4_3x6',
    name: 'Compact A4 (3x6) - 18 Labels',
    cols: 3,
    rows: 6,
    pagePadding: 8,
    gap: 2,
    stickerPadding: 4,
    codeType: 'ean13'
  },
  {
    id: 'a4_1x3',
    name: 'Large A4 (1x3) - 3 Labels',
    cols: 1,
    rows: 3,
    pagePadding: 12,
    gap: 5,
    stickerPadding: 10,
    codeType: 'both'
  }
];

export default function TemplateConfig({ config, onConfigChange, savedTemplates = [], onSaveTemplate, onDeleteTemplate }) {
  const [templateName, setTemplateName] = useState('');
  const [activePreset, setActivePreset] = useState('a4_2x4');

  const handlePresetChange = (presetId) => {
    setActivePreset(presetId);
    if (presetId === 'custom') return;
    
    const preset = PRESETS.find(p => p.id === presetId);
    if (preset) {
      onConfigChange({
        ...config,
        cols: preset.cols,
        rows: preset.rows,
        pagePadding: preset.pagePadding,
        gap: preset.gap,
        stickerPadding: preset.stickerPadding,
        codeType: preset.codeType
      });
    }
  };

  const handleSavedTemplateChange = (tmpl) => {
    setActivePreset('custom');
    onConfigChange({
      ...config,
      cols: tmpl.cols,
      rows: tmpl.rows,
      pagePadding: tmpl.pagePadding,
      gap: tmpl.gap,
      stickerPadding: tmpl.stickerPadding,
      codeType: tmpl.codeType
    });
  };

  const handleNumberChange = (field, val) => {
    setActivePreset('custom');
    const num = parseInt(val, 10);
    onConfigChange({
      ...config,
      [field]: !isNaN(num) && num >= 0 ? num : 0
    });
  };

  const handleSelectChange = (field, val) => {
    onConfigChange({
      ...config,
      [field]: val
    });
  };

  const handleSaveClick = () => {
    if (!templateName.trim()) {
      alert("Please enter a name for the template.");
      return;
    }
    onSaveTemplate({
      name: templateName,
      cols: config.cols,
      rows: config.rows,
      pagePadding: config.pagePadding,
      gap: config.gap,
      stickerPadding: config.stickerPadding,
      codeType: config.codeType
    });
    setTemplateName('');
  };

  return (
    <div className="template-config-section" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem', alignItems: 'start' }}>
      
      {/* Configuration Controls */}
      <div className="glass-panel">
        <div className="panel-header">
          <h2><Sliders size={20} /> Layout & Dimension Settings</h2>
        </div>

        <div className="grid-form" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
          
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label className="form-label">Select Layout Template</label>
            <select 
              className="form-select" 
              value={activePreset} 
              onChange={(e) => handlePresetChange(e.target.value)}
            >
              {PRESETS.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
              <option value="custom">Custom Grid Settings...</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Grid Columns</label>
            <input 
              type="number" 
              className="form-input" 
              min="1" 
              max="5"
              value={config.cols}
              onChange={(e) => handleNumberChange('cols', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Grid Rows</label>
            <input 
              type="number" 
              className="form-input" 
              min="1" 
              max="10"
              value={config.rows}
              onChange={(e) => handleNumberChange('rows', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Page Padding (mm)</label>
            <input 
              type="number" 
              className="form-input" 
              min="0" 
              value={config.pagePadding}
              onChange={(e) => handleNumberChange('pagePadding', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sticker Gap (mm)</label>
            <input 
              type="number" 
              className="form-input" 
              min="0" 
              value={config.gap}
              onChange={(e) => handleNumberChange('gap', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sticker Padding (mm)</label>
            <input 
              type="number" 
              className="form-input" 
              min="0" 
              value={config.stickerPadding}
              onChange={(e) => handleNumberChange('stickerPadding', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Code Display Mode</label>
            <select 
              className="form-select" 
              value={config.codeType} 
              onChange={(e) => handleSelectChange('codeType', e.target.value)}
            >
              <option value="ean13">EAN-13 Barcode Only</option>
              <option value="qr">QR Code Only</option>
              <option value="both">Both (EAN-13 + QR Code)</option>
              <option value="none">No Code (Text-only label)</option>
            </select>
          </div>

        </div>

        {/* Save Template Action */}
        <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem', marginTop: '1rem' }}>
          <input 
            type="text" 
            placeholder="Template name (e.g. Warehouse A4)" 
            className="form-input"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
          />
          <button className="btn btn-primary" onClick={handleSaveClick} style={{ whiteSpace: 'nowrap' }}>
            <Save size={18} /> Save Preset
          </button>
        </div>
      </div>

      {/* Saved Custom Presets */}
      <div className="glass-panel" style={{ height: '100%', minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
        <div className="panel-header">
          <h2><Layout size={20} /> Saved Templates</h2>
        </div>

        {savedTemplates.length === 0 ? (
          <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', flexDirection: 'column', gap: '0.5rem' }}>
            <Layout size={32} style={{ opacity: 0.3 }} />
            <p style={{ fontSize: '0.9rem' }}>No custom templates saved yet.</p>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', flexGrow: 1, overflowY: 'auto' }}>
            {savedTemplates.map(tmpl => (
              <li 
                key={tmpl.id} 
                className="validation-item" 
                style={{ 
                  backgroundColor: 'var(--bg-secondary)', 
                  border: '1px solid var(--border-color)', 
                  color: 'var(--text-primary)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  padding: '0.75rem 1rem' 
                }}
              >
                <div style={{ cursor: 'pointer', flexGrow: 1 }} onClick={() => handleSavedTemplateChange(tmpl)}>
                  <p style={{ fontWeight: '600', fontSize: '0.9rem' }}>{tmpl.name}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Grid: {tmpl.cols}x{tmpl.rows} | Gap: {tmpl.gap}mm | {tmpl.codeType.toUpperCase()}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button 
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 8px' }}
                    onClick={() => handleSavedTemplateChange(tmpl)}
                    title="Load template"
                  >
                    <Eye size={14} />
                  </button>
                  <button 
                    className="btn btn-danger btn-sm"
                    style={{ padding: '4px 8px', backgroundColor: 'transparent', color: 'var(--error)' }}
                    onClick={() => onDeleteTemplate(tmpl.id)}
                    title="Delete template"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

    </div>
  );
}
