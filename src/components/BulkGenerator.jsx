import React, { useState, useRef, useMemo } from 'react';
import { Download, Upload, AlertCircle, CheckCircle, Search, Trash2, Printer, FileSpreadsheet, AlertTriangle, ArrowRight } from 'lucide-react';
import * as XLSX from 'xlsx';
import { isValidEAN13, autocompleteEAN } from '../utils/barcodeHelper';
import PreviewArea from './PreviewArea';

const REQUIRED_HEADERS = [
  "PO Number",
  "Consignment Number",
  "Invoice Number",
  "SKU",
  "FSN Number",
  "EAN Code",
  "Quantity",
  "Number of Stickers"
];

export default function BulkGenerator({ config, logo, isAdmin }) {
  const [fileData, setFileData] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [errors, setErrors] = useState([]);
  const [fileName, setFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Table search and pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fileInputRef = useRef(null);

  // 1. Download Excel Template
  const handleDownloadTemplate = () => {
    const worksheet = XLSX.utils.aoa_to_sheet([REQUIRED_HEADERS]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Flipkart Template");
    XLSX.writeFile(workbook, "flipkart_barcode_template.xlsx");
  };

  // 2. Upload and Parse Excel File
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
    if (file) await processExcelFile(file);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) await processExcelFile(file);
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const processExcelFile = (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls'].includes(ext)) {
      setErrors(["Unsupported file format. Please upload an Excel (.xlsx/.xls) file."]);
      return;
    }

    setLoading(true);
    setErrors([]);
    setWarnings([]);
    setFileData([]);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        if (workbook.SheetNames.length === 0) {
          setErrors(["The uploaded Excel file contains no worksheets."]);
          setLoading(false);
          return;
        }

        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "", header: 1 });

        if (rawRows.length === 0) {
          setErrors(["The worksheet is empty."]);
          setLoading(false);
          return;
        }

        const normalizeHeader = (str) => {
          return String(str || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ');
        };

        // Validate Headers
        const fileHeaders = rawRows[0].map(h => String(h || ""));
        const normalizedFileHeaders = fileHeaders.map(normalizeHeader);

        const missingHeaders = REQUIRED_HEADERS.filter(h => {
          return !normalizedFileHeaders.includes(normalizeHeader(h));
        });

        if (missingHeaders.length > 0) {
          setErrors([`Missing required columns: ${missingHeaders.join(", ")}`]);
          setLoading(false);
          return;
        }

        // Map header name to index in the uploaded file
        const headerIndexes = {};
        REQUIRED_HEADERS.forEach(h => {
          headerIndexes[h] = normalizedFileHeaders.indexOf(normalizeHeader(h));
        });

        // Parse rows
        const parsedRows = [];
        const fileErrors = [];
        const fileWarnings = [];
        let dataRowsCount = 0;

        for (let i = 1; i < rawRows.length; i++) {
          const row = rawRows[i];
          const rowNum = i + 1;

          // Check if row is completely blank
          const isBlankRow = !row || row.length === 0 || row.every(val => String(val || "").trim() === "");
          if (isBlankRow) continue;

          dataRowsCount++;

          // Map values based on headerIndexes
          const mappedRow = {};
          REQUIRED_HEADERS.forEach((header) => {
            const idx = headerIndexes[header];
            mappedRow[header] = idx !== -1 && row[idx] !== undefined ? String(row[idx]).trim() : "";
          });

          const po = mappedRow["PO Number"];
          const consignment = mappedRow["Consignment Number"];
          const invoice = mappedRow["Invoice Number"];
          const sku = mappedRow["SKU"];
          const fsn = mappedRow["FSN Number"];
          const ean = mappedRow["EAN Code"];
          const quantityStr = mappedRow["Quantity"];
          const stickersStr = mappedRow["Number of Stickers"];

          // Validation rules:
          // 1. EAN Code must exist
          if (!ean) {
            fileErrors.push(`Row ${rowNum}: EAN Code is empty.`);
          } else {
            const cleanBarcode = ean.replace(/\s+/g, '');
            const autocompleted = autocompleteEAN(cleanBarcode);
            if (autocompleted) {
              if (cleanBarcode.length === 12) {
                fileWarnings.push(`Row ${rowNum}: Barcode was 12 digits. Automatically appended check digit: "${autocompleted}"`);
              }
              mappedRow["EAN Code"] = autocompleted;
              if (!isValidEAN13(autocompleted)) {
                fileWarnings.push(`Row ${rowNum}: Barcode "${autocompleted}" has an invalid EAN-13 checksum.`);
              }
            } else {
              // Fallback to Code 128 check
              if (!/^[a-zA-Z0-9\-_./\s]+$/.test(cleanBarcode)) {
                fileErrors.push(`Row ${rowNum}: EAN Code "${ean}" is invalid (must be a valid numeric EAN or valid alphanumeric code).`);
              } else {
                fileWarnings.push(`Row ${rowNum}: Barcode "${ean}" is alphanumeric. It will print using CODE-128.`);
              }
            }
          }

          // 2. Quantity validation
          if (!quantityStr) {
            fileErrors.push(`Row ${rowNum}: Quantity is empty.`);
          } else {
            const qty = parseInt(quantityStr, 10);
            if (isNaN(qty) || qty < 0) {
              fileErrors.push(`Row ${rowNum}: Quantity "${quantityStr}" is invalid (must be a numeric value).`);
            }
          }

          // 3. Number of Stickers validation
          if (!stickersStr) {
            fileErrors.push(`Row ${rowNum}: Number of Stickers is empty.`);
          } else {
            const stickers = parseInt(stickersStr, 10);
            if (isNaN(stickers) || stickers <= 0) {
              fileErrors.push(`Row ${rowNum}: Number of Stickers "${stickersStr}" is invalid (must be a positive numeric value).`);
            }
          }

          const qtyVal = parseInt(quantityStr, 10) || 0;
          const stickersVal = parseInt(stickersStr, 10) || 0;

          parsedRows.push({
            id: `bulk-${po || 'N/A'}-${rowNum}-${Math.random().toString(36).substr(2, 5)}`,
            poNumber: po || 'N/A',
            consignmentNumber: consignment,
            invoiceNumber: invoice,
            sku: sku,
            fsnNumber: fsn,
            eanBarcode: mappedRow["EAN Code"] || ean,
            quantity: qtyVal,
            boxQuantity: stickersVal, // Maps to quantity field in preview loop
            isBulk: true
          });
        }

        if (dataRowsCount === 0) {
          setErrors(["The sheet contains no data rows (Empty upload)."]);
          setLoading(false);
          return;
        }

        if (fileErrors.length > 0) {
          setErrors(fileErrors);
        } else {
          setFileData(parsedRows);
          setWarnings(fileWarnings);
        }
      } catch (err) {
        setErrors([`Failed to parse Excel file: ${err.message}`]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };


  const handleReset = () => {
    setFileData([]);
    setWarnings([]);
    setErrors([]);
    setFileName("");
    setSearchQuery("");
  };

  // Search filter for Table Preview
  const filteredTableData = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return fileData;
    return fileData.filter(row => 
      row.poNumber.toLowerCase().includes(q) ||
      row.sku.toLowerCase().includes(q) ||
      row.eanBarcode.toLowerCase().includes(q) ||
      row.invoiceNumber.toLowerCase().includes(q) ||
      row.consignmentNumber.toLowerCase().includes(q)
    );
  }, [fileData, searchQuery]);

  // Paginated records for table preview
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTableData.slice(start, start + itemsPerPage);
  }, [filteredTableData, currentPage]);

  const totalTablePages = Math.ceil(filteredTableData.length / itemsPerPage);

  return (
    <div className="bulk-generator-view" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Step 1 & 2 Layout */}
      <div className="uploader-section no-print" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Upload Panel */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="panel-header" style={{ marginBottom: '0.5rem' }}>
            <h2>1. Download & Upload Template</h2>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
            <button 
              type="button" 
              className="btn btn-primary" 
              onClick={handleDownloadTemplate} 
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Download size={18} /> Download Excel Template
            </button>
          </div>

          <div 
            className={`upload-zone ${isDragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            style={{ marginTop: '0.5rem' }}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              accept=".xlsx, .xls" 
              style={{ display: 'none' }} 
            />
            <FileSpreadsheet size={40} className="upload-icon" />
            {loading ? (
              <p style={{ fontWeight: '500' }}>Processing Excel file, please wait...</p>
            ) : (
              <>
                <p style={{ fontWeight: '500' }}>
                  {fileName ? `Active File: ${fileName}` : 'Drag & Drop your Flipkart Excel Template here'}
                </p>
                <span className="upload-hint">or click to browse from your device</span>
              </>
            )}
          </div>
        </div>

        {/* Validation / Log Panel */}
        <div className="glass-panel" style={{ height: '100%', minHeight: '340px', display: 'flex', flexDirection: 'column' }}>
          <div className="panel-header" style={{ marginBottom: '0.5rem' }}>
            <h2>2. Validation Status</h2>
          </div>

          {!fileName ? (
            <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', flexDirection: 'column', gap: '0.5rem' }}>
              <CheckCircle size={36} style={{ opacity: 0.3 }} />
              <p>Upload a filled template to validate.</p>
            </div>
          ) : (
            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {errors.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexGrow: 1 }}>
                  <span className="validation-item error" style={{ fontWeight: '600' }}>
                    <AlertCircle size={18} style={{ marginRight: '6px' }} />
                    {errors.length} Errors Found (Upload Blocked)
                  </span>
                  <ul className="validation-list" style={{ flexGrow: 1, overflowY: 'auto', maxHeight: '200px' }}>
                    {errors.map((err, idx) => (
                      <li key={idx} className="validation-item error" style={{ padding: '0.5rem' }}>
                        <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexGrow: 1 }}>
                  <span className="validation-item success" style={{ fontWeight: '600', justifyContent: 'center' }}>
                    <CheckCircle size={18} style={{ marginRight: '6px' }} />
                    Template Validated Successfully!
                  </span>
                  
                  {warnings.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexGrow: 1 }}>
                      <span className="validation-item warning" style={{ fontWeight: '600' }}>
                        <AlertTriangle size={18} style={{ marginRight: '6px' }} />
                        {warnings.length} Warnings Found (Review below)
                      </span>
                      <ul className="validation-list" style={{ flexGrow: 1, overflowY: 'auto', maxHeight: '150px' }}>
                        {warnings.map((warn, idx) => (
                          <li key={idx} className="validation-item warning" style={{ padding: '0.5rem' }}>
                            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                            <span>{warn}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-secondary)', gap: '0.5rem' }}>
                      <CheckCircle size={32} style={{ color: 'var(--success)' }} />
                      <p style={{ fontSize: '0.9rem' }}>All columns and records are 100% correct!</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* Preview Table Section */}
      {fileData.length > 0 && (
        <div className="glass-panel no-print" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="panel-header">
            <h2>3. Uploaded Records Preview ({fileData.length} rows)</h2>
            <button className="btn btn-danger btn-sm" onClick={handleReset} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Trash2 size={16} /> Clear Upload
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
            <div className="search-input-wrapper" style={{ flexGrow: 1, maxWidth: '400px' }}>
              <Search size={18} className="search-icon" />
              <input 
                type="text" 
                placeholder="Search table by PO, SKU, Barcode, Invoice..."
                className="form-input"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              />
            </div>
          </div>

          {filteredTableData.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No rows matched your search.</p>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>PO Number</th>
                      <th>Consignment</th>
                      <th>Invoice</th>
                      <th>SKU</th>
                      <th>FSN Number</th>
                      <th>EAN Code</th>
                      <th>Quantity</th>
                      <th>Number of Stickers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((row) => (
                      <tr key={row.id}>
                        <td style={{ fontWeight: '600' }}>{row.poNumber}</td>
                        <td>{row.consignmentNumber || '-'}</td>
                        <td>{row.invoiceNumber || '-'}</td>
                        <td>{row.sku || '-'}</td>
                        <td>{row.fsnNumber || '-'}</td>
                        <td>{row.eanBarcode}</td>
                        <td>{row.quantity}</td>
                        <td>{row.boxQuantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination */}
              {totalTablePages > 1 && (
                <div className="pagination-controls" style={{ marginTop: '1rem' }}>
                  <button 
                    className="btn btn-secondary btn-sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(c => Math.max(c - 1, 1))}
                  >
                    Previous
                  </button>
                  <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>
                    Page {currentPage} of {totalTablePages}
                  </span>
                  <button 
                    className="btn btn-secondary btn-sm"
                    disabled={currentPage === totalTablePages}
                    onClick={() => setCurrentPage(c => Math.min(c + 1, totalTablePages))}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Main Sticker Sheets Preview and Printing */}
      {fileData.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="no-print" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>
            <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', fontWeight: '600' }}>4. Barcode Sticker Sheets</h2>
          </div>
          <PreviewArea 
            data={fileData}
            config={config}
            logo={logo}
            isAdmin={isAdmin}
            onReset={handleReset}
          />
        </div>
      )}

    </div>
  );
}
