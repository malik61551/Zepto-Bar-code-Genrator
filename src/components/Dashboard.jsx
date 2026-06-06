import React from 'react';
import { Layers, FileText, ShoppingBag, LayoutGrid, ArrowRight, Upload, Clock, AlertTriangle, Eye } from 'lucide-react';
import { downloadExcelTemplate, downloadCSVTemplate } from '../utils/templateDownloader';

export default function Dashboard({ data, history, onNavigate, isAdmin = false, visits = 0 }) {
  // Compute metrics from current data
  const totalPOs = new Set(data.map(item => item.poNumber).filter(Boolean)).size;
  const totalProducts = new Set(data.map(item => item.eanBarcode).filter(Boolean)).size;
  const totalStickers = data.reduce((sum, item) => sum + (item.boxQuantity || 0), 0);
  const totalPages = Math.ceil(totalStickers / 8); // 8 stickers per A4 page

  // Group current data by PO
  const poSummaries = React.useMemo(() => {
    const groups = {};
    data.forEach(item => {
      if (!groups[item.poNumber]) {
        groups[item.poNumber] = {
          poNumber: item.poNumber,
          productsCount: 0,
          stickersCount: 0,
          location: item.location
        };
      }
      groups[item.poNumber].productsCount += 1;
      groups[item.poNumber].stickersCount += item.boxQuantity;
    });
    return Object.values(groups);
  }, [data]);

  return (
    <div className="dashboard-view">
      {/* Metric Cards Grid */}
      <div className="dashboard-grid">
        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: '#6366f1' }}>
            <FileText size={24} />
          </div>
          <div className="metric-info">
            <h3>Total POs</h3>
            <p>{totalPOs}</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: '#10b981' }}>
            <ShoppingBag size={24} />
          </div>
          <div className="metric-info">
            <h3>Total Products</h3>
            <p>{totalProducts}</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: '#f59e0b' }}>
            <Layers size={24} />
          </div>
          <div className="metric-info">
            <h3>Total Stickers</h3>
            <p>{totalStickers}</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: '#3b82f6' }}>
            <LayoutGrid size={24} />
          </div>
          <div className="metric-info">
            <h3>A4 Pages</h3>
            <p>{totalPages}</p>
          </div>
        </div>

        {/* Private Admin Metric: Page Visits */}
        {isAdmin && (
          <div className="metric-card" style={{ border: '1px solid var(--success)' }}>
            <div className="metric-icon-wrapper" style={{ backgroundColor: 'var(--success)' }}>
              <Eye size={24} />
            </div>
            <div className="metric-info">
              <h3>Page Visits</h3>
              <p>{visits}</p>
            </div>
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <div className="glass-panel text-center" style={{ padding: '4rem 2rem' }}>
          <div className="upload-icon" style={{ marginBottom: '1.5rem', display: 'inline-flex', padding: '1rem', borderRadius: '50%', backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
            <Upload size={48} className="text-indigo-500" />
          </div>
          <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem', marginBottom: '0.75rem' }}>No Active Sticker Session</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '500px', margin: '0 auto 2rem auto', lineHeight: '1.6' }}>
            Download the standard PO sticker template, fill in your dataset, and upload it to validate, preview, and generate print-ready barcode labels.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={downloadExcelTemplate} style={{ background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)' }}>
              Download Excel Template (Recommended)
            </button>
            <button type="button" className="btn btn-secondary" onClick={downloadCSVTemplate}>
              Download CSV Template
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('generator')}>
              Go to Generator <ArrowRight size={18} />
            </button>
          </div>
        </div>
      ) : (
        <div className="dashboard-content-grid" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
          <div className="glass-panel">
            <div className="panel-header">
              <h2>Current Session Summary</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('generator')}>
                View Preview
              </button>
            </div>
            
            <table className="history-table">
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Default Location</th>
                  <th>Unique Items</th>
                  <th>Total Label Stickers</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {poSummaries.map(summary => (
                  <tr key={summary.poNumber}>
                    <td style={{ fontWeight: '600' }}>{summary.poNumber}</td>
                    <td><span className="location-badge" style={{ backgroundColor: '#10b981' }}>{summary.location || 'N/A'}</span></td>
                    <td>{summary.productsCount}</td>
                    <td>{summary.stickersCount}</td>
                    <td>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
                        onClick={() => onNavigate('generator', { filterPo: summary.poNumber })}
                      >
                        Preview PO
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* History and Saved templates - visible ONLY to Admin */}
      {isAdmin && history && history.length > 0 && (
        <div className="glass-panel" style={{ marginTop: '2rem' }}>
          <div className="panel-header">
            <h2><Clock size={18} /> Recent Upload History (Admin Only)</h2>
            <button className="btn btn-secondary" onClick={() => onNavigate('history')}>
              View All History
            </button>
          </div>
          <table className="history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>File Name</th>
                <th>Rows</th>
                <th>Stickers</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 5).map((item, idx) => (
                <tr key={idx}>
                  <td>{new Date(item.timestamp).toLocaleString()}</td>
                  <td>{item.fileName}</td>
                  <td>{item.totalRows}</td>
                  <td>{item.totalStickers}</td>
                  <td>
                    <span 
                      style={{ 
                        display: 'inline-flex',
                        alignItems: 'center', 
                        gap: '4px',
                        fontSize: '12px',
                        color: item.warningsCount > 0 ? 'var(--warning)' : 'var(--success)'
                      }}
                    >
                      {item.warningsCount > 0 ? (
                        <>
                          <AlertTriangle size={14} />
                          {item.warningsCount} Warnings
                        </>
                      ) : (
                        'Valid'
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
