import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Settings, 
  History, 
  Sliders, 
  Printer, 
  Sun, 
  Moon, 
  BarChart2, 
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import FileUploader from './components/FileUploader';
import TemplateConfig from './components/TemplateConfig';
import PreviewArea from './components/PreviewArea';
import HistoryPanel from './components/HistoryPanel';
import BulkGenerator from './components/BulkGenerator';

import { db } from './firebase';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  increment, 
  collection, 
  getDocs, 
  deleteDoc, 
  query, 
  orderBy 
} from 'firebase/firestore';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('po_barcode_theme') || 'dark');
  const [stickerData, setStickerData] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  
  // Custom logo (base64 string)
  const [logo, setLogo] = useState(() => localStorage.getItem('po_barcode_logo') || null);
  
  // Layout grid config
  const [config, setConfig] = useState({
    cols: 2,
    rows: 4,
    pagePadding: 10,
    gap: 4,
    stickerPadding: 6,
    codeType: 'ean13'
  });

  const [savedTemplates, setSavedTemplates] = useState([]);
  const [history, setHistory] = useState([]);
  const [visits, setVisits] = useState(0);

  // Admin authorization states
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('po_admin_logged') === 'true');
  const [adminEmail, setAdminEmail] = useState(() => sessionStorage.getItem('po_admin_email') || '');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmailInput, setLoginEmailInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Apply dark/light theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('po_barcode_theme', theme);
  }, [theme]);

  // Log page visit on mount
  useEffect(() => {
    const logVisit = async () => {
      try {
        const visitRef = doc(db, 'metrics', 'visits');
        await setDoc(visitRef, { count: increment(1) }, { merge: true });
      } catch (err) {
        console.warn("Analytics write failed:", err);
      }
    };
    logVisit();
    fetchTemplates();
  }, []);

  // Fetch admin logs and metrics when admin log status changes
  useEffect(() => {
    if (isAdmin && adminEmail) {
      fetchHistory();
      fetchVisits();
    } else {
      setHistory([]);
      setVisits(0);
    }
  }, [isAdmin, adminEmail]);

  const toggleTheme = () => {
    setTheme(t => (t === 'dark' ? 'light' : 'dark'));
  };

  // 1. Fetch History (Admin Only)
  const fetchHistory = async () => {
    try {
      const q = query(collection(db, 'jobs'), orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      const jobs = [];
      querySnapshot.forEach((docSnap) => {
        jobs.push(docSnap.data());
      });
      setHistory(jobs);
    } catch (err) {
      console.warn("Error fetching history from Firestore:", err);
    }
  };

  // 2. Fetch Visitor Counts (Admin Only)
  const fetchVisits = async () => {
    try {
      const docSnap = await getDoc(doc(db, 'metrics', 'visits'));
      if (docSnap.exists()) {
        setVisits(docSnap.data().count || 0);
      }
    } catch (err) {
      console.warn("Error fetching visits from Firestore:", err);
    }
  };

  // 3. Fetch Templates
  const fetchTemplates = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'templates'));
      const templates = [];
      querySnapshot.forEach((docSnap) => {
        templates.push(docSnap.data());
      });
      setSavedTemplates(templates);
    } catch (err) {
      console.warn("Firestore templates collection offline. Reading localStorage.");
      const local = localStorage.getItem('po_barcode_templates');
      setSavedTemplates(local ? JSON.parse(local) : []);
    }
  };

  // 4. Log Uploaded Session (Public API post, but in-memory process, no local history leaking)
  const handleDataLoaded = async (fileResult) => {
    setStickerData(fileResult.data);
    setWarnings(fileResult.warnings);
    setActiveFile(fileResult.fileName);
    setActiveTab('generator'); // Switch to editor immediately after upload

    const newJob = {
      id: 'job-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
      timestamp: Date.now(),
      fileName: fileResult.fileName,
      totalRows: fileResult.summary.totalRows,
      totalStickers: fileResult.summary.totalStickers,
      warningsCount: fileResult.warnings.length,
      data: fileResult.data
    };

    // Attempt backend save (so admin can review it). Do not store in user localStorage.
    try {
      await setDoc(doc(db, 'jobs', newJob.id), newJob);
      if (isAdmin) {
        fetchHistory(); // Refresh history for logged-in admin immediately
      }
    } catch (err) {
      console.warn("Firestore offline. Job processed strictly in-memory.");
    }
  };

  // 5. Save Custom Layout Template
  const handleSaveTemplate = async (newTemplate) => {
    const templateWithId = {
      ...newTemplate,
      id: 'tmpl-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5)
    };

    try {
      await setDoc(doc(db, 'templates', templateWithId.id), templateWithId);
      fetchTemplates();
      alert("Template saved successfully!");
    } catch (err) {
      console.warn("Firestore offline. Saving template to localStorage.", err);
      // Local Storage Fallback
      const updatedTemplates = [...savedTemplates, templateWithId];
      setSavedTemplates(updatedTemplates);
      localStorage.setItem('po_barcode_templates', JSON.stringify(updatedTemplates));
      alert("Template saved successfully (Local Offline Store)!");
    }
  };

  // 6. Delete Custom Layout Template
  const handleDeleteTemplate = async (templateId) => {
    try {
      await deleteDoc(doc(db, 'templates', templateId));
      fetchTemplates();
    } catch (err) {
      console.warn("Firestore offline. Deleting template from localStorage.");
      // Local Storage Fallback
      const updatedTemplates = savedTemplates.filter(t => t.id !== templateId);
      setSavedTemplates(updatedTemplates);
      localStorage.setItem('po_barcode_templates', JSON.stringify(updatedTemplates));
    }
  };

  // 7. Reload job from history for reprint (Admin Only)
  const handleReloadJob = (job) => {
    setStickerData(job.data);
    setWarnings([]); // Clear warnings as it's already verified
    setActiveFile(job.fileName);
    setActiveTab('generator');
  };

  // 8. Delete job entry from history (Admin Only)
  const handleDeleteJob = async (jobId) => {
    if (!confirm("Are you sure you want to delete this job record?")) return;
    
    try {
      await deleteDoc(doc(db, 'jobs', jobId));
      fetchHistory();
    } catch (err) {
      console.warn("Firestore delete operation failed.");
    }
  };

  // 9. Admin Login triggers
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (loginEmailInput.trim().toLowerCase() === 'malik61551@gmail.com') {
      setIsAdmin(true);
      setAdminEmail('malik61551@gmail.com');
      sessionStorage.setItem('po_admin_logged', 'true');
      sessionStorage.setItem('po_admin_email', 'malik61551@gmail.com');
      setShowLoginModal(false);
      setLoginEmailInput('');
      setLoginError('');
    } else {
      setLoginError('Invalid email address. Access denied.');
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    setAdminEmail('');
    sessionStorage.removeItem('po_admin_logged');
    sessionStorage.removeItem('po_admin_email');
    if (activeTab === 'history') {
      setActiveTab('dashboard');
    }
  };

  // 10. Handle Logo uploading
  const handleLogoChange = (newLogo) => {
    setLogo(newLogo);
    if (newLogo) {
      localStorage.setItem('po_barcode_logo', newLogo);
    } else {
      localStorage.removeItem('po_barcode_logo');
    }
  };

  const handleNavigate = (tab, params = {}) => {
    setActiveTab(tab);
  };

  const handleReset = () => {
    setStickerData([]);
    setWarnings([]);
    setActiveFile(null);
    setActiveTab('dashboard');
  };

  return (
    <div className="app-container">
      
      {/* Sidebar Navigation */}
      <nav className="sidebar no-print">
        <div>
          <div className="logo-container">
            <div className="logo-icon">PO</div>
            <div className="logo-text">PO Barcode</div>
          </div>
          
          <ul className="nav-links">
            <li 
              className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </li>
            
            <li 
              className={`nav-item ${activeTab === 'generator' ? 'active' : ''}`}
              onClick={() => setActiveTab('generator')}
            >
              <Printer size={18} />
              <span>Sticker Generator</span>
            </li>
            
            <li 
              className={`nav-item ${activeTab === 'bulk-generator' ? 'active' : ''}`}
              onClick={() => setActiveTab('bulk-generator')}
            >
              <FileSpreadsheet size={18} />
              <span>Flipkart Barcode Generator</span>
            </li>

            <li 
              className={`nav-item ${activeTab === 'templates' ? 'active' : ''}`}
              onClick={() => setActiveTab('templates')}
            >
              <Sliders size={18} />
              <span>Grid Settings</span>
            </li>

            {isAdmin && (
              <li 
                className={`nav-item ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}
              >
                <History size={18} />
                <span>Upload History</span>
              </li>
            )}
          </ul>
        </div>

        {/* Admin Portal Toggle */}
        <div style={{ marginTop: 'auto', marginBottom: '1.25rem' }}>
          {isAdmin ? (
            <button 
              className="btn btn-secondary btn-sm" 
              style={{ width: '100%', fontSize: '0.8rem', padding: '0.45rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
              onClick={handleLogout}
            >
              Admin: Sign Out
            </button>
          ) : (
            <button 
              className="btn btn-secondary btn-sm" 
              style={{ width: '100%', fontSize: '0.8rem', padding: '0.45rem', border: '1px dashed var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
              onClick={() => { setShowLoginModal(true); setLoginError(''); setLoginEmailInput(''); }}
            >
              Admin Access
            </button>
          )}
        </div>

        {/* Theme Settings Toggle */}
        <div className="theme-toggle-container">
          <span className="theme-label">
            {theme === 'dark' ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Moon size={14} /> Dark Mode</span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Sun size={14} /> Light Mode</span>
            )}
          </span>
          <label className="switch">
            <input type="checkbox" checked={theme === 'light'} onChange={toggleTheme} />
            <span className="slider"></span>
          </label>
        </div>
      </nav>

      {/* Main Panel Content */}
      <main className="main-content">
        
        {/* Top Header Row */}
        <header className="header-bar no-print">
          <div className="page-title">
            <h1>
              {activeTab === 'dashboard' && 'Operations Dashboard'}
              {activeTab === 'generator' && 'Sticker Sheet Generator'}
              {activeTab === 'bulk-generator' && 'Flipkart Barcode Generator'}
              {activeTab === 'templates' && 'Sticker Sheet Configurator'}
              {activeTab === 'history' && 'Job Upload Archives'}
            </h1>
            <p>
              {activeTab === 'dashboard' && 'Overview of active PO items, templates, and recent print actions.'}
              {activeTab === 'generator' && 'Upload data, configure company logo, and preview A4 sticker sheets.'}
              {activeTab === 'bulk-generator' && 'Download template, upload bulk sheet, preview, and print labels.'}
              {activeTab === 'templates' && 'Design custom sticker layouts, paddings, gaps, and barcode modes.'}
              {activeTab === 'history' && 'Access and reprint previous barcode print executions.'}
            </p>
          </div>
        </header>

        {/* Active Tab Router */}
        {activeTab === 'dashboard' && (
          <Dashboard 
            data={stickerData} 
            history={history} 
            onNavigate={handleNavigate} 
            isAdmin={isAdmin}
            visits={visits}
          />
        )}

        {activeTab === 'generator' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <FileUploader 
              onDataLoaded={handleDataLoaded} 
              logo={logo} 
              onLogoChange={handleLogoChange}
              warnings={warnings}
              activeFile={activeFile}
            />
            
            {stickerData.length > 0 && (
              <PreviewArea 
                data={stickerData} 
                config={config} 
                logo={logo} 
                isAdmin={isAdmin}
                onReset={handleReset}
              />
            )}
          </div>
        )}

        {activeTab === 'bulk-generator' && (
          <BulkGenerator 
            config={config} 
            logo={logo} 
            isAdmin={isAdmin}
          />
        )}

        {activeTab === 'templates' && (
          <TemplateConfig 
            config={config} 
            onConfigChange={setConfig} 
            savedTemplates={savedTemplates}
            onSaveTemplate={handleSaveTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        )}

        {activeTab === 'history' && isAdmin && (
          <HistoryPanel 
            history={history} 
            onReloadJob={handleReloadJob} 
            onDeleteJob={handleDeleteJob} 
          />
        )}

      </main>

      {/* Admin Login Dialog Overlay */}
      {showLoginModal && (
        <div className="login-modal-overlay no-print" style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass-panel" style={{ width: '380px', padding: '2rem', border: '1px solid var(--border-color)', margin: '1rem' }}>
            <div className="panel-header" style={{ marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h2 style={{ fontSize: '1.2rem', fontFamily: 'var(--font-title)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                Admin Authentication
              </h2>
            </div>
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Admin Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  required 
                  placeholder="admin@example.com"
                  value={loginEmailInput}
                  onChange={(e) => setLoginEmailInput(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
              {loginError && (
                <div style={{ color: 'var(--error)', fontSize: '0.85rem', fontWeight: '600' }}>
                  {loginError}
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowLoginModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Log In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
