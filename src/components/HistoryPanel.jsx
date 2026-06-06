import React from 'react';
import { Clock, RefreshCw, Trash2, Calendar, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

export default function HistoryPanel({ history, onReloadJob, onDeleteJob }) {
  return (
    <div className="history-panel-section">
      <div className="glass-panel">
        <div className="panel-header">
          <h2><Clock size={20} /> Admin Upload History</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Reprint label sheets from previous file uploads.
          </p>
        </div>

        {history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
            <Calendar size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>No Upload History</h3>
            <p>Once you upload and generate stickers, they will show up here for administrative reprinting.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="history-table">
              <thead>
                <tr>
                  <th>Uploaded Date</th>
                  <th>File Name</th>
                  <th>Total Rows</th>
                  <th>Total Stickers</th>
                  <th>Status / Warnings</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((job) => {
                  const uploadDate = new Date(job.timestamp).toLocaleString();
                  const hasWarnings = job.warningsCount > 0;
                  
                  return (
                    <tr key={job.id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: 'none', height: '100%' }}>
                        <Calendar size={14} style={{ color: 'var(--text-secondary)' }} />
                        <span>{uploadDate}</span>
                      </td>
                      <td style={{ fontWeight: '500' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <FileText size={16} style={{ color: 'var(--accent-color)' }} />
                          {job.fileName}
                        </span>
                      </td>
                      <td>{job.totalRows}</td>
                      <td>{job.totalStickers}</td>
                      <td>
                        <span 
                          style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: '4px',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            backgroundColor: hasWarnings ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                            color: hasWarnings ? 'var(--warning)' : 'var(--success)'
                          }}
                        >
                          {hasWarnings ? (
                            <>
                              <AlertTriangle size={12} />
                              {job.warningsCount} Warnings
                            </>
                          ) : (
                            <>
                              <CheckCircle size={12} />
                              Valid
                            </>
                          )}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button 
                            className="btn btn-secondary btn-sm"
                            style={{ 
                              padding: '0.4rem 0.8rem', 
                              fontSize: '0.85rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                            onClick={() => onReloadJob(job)}
                            title="Reload data for printing"
                          >
                            <RefreshCw size={14} /> Reprint
                          </button>
                          <button 
                            className="btn btn-danger btn-sm"
                            style={{ 
                              padding: '0.4rem', 
                              backgroundColor: 'transparent', 
                              color: 'var(--error)',
                              border: '1px solid transparent'
                            }}
                            onClick={() => onDeleteJob(job.id)}
                            title="Delete record"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
