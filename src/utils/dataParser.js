import * as XLSX from 'xlsx';
import { isValidEAN13, autocompleteEAN } from './barcodeHelper';

/**
 * Standardized column mappings to match variations in uploaded files.
 */
const COLUMN_MAPPINGS = {
  poNumber: ['po number', 'po', 'purchase order', 'ponumber', 'po_number', 'po#'],
  boxQuantity: ['box quantity', 'quantity', 'qty', 'box qty', 'box_quantity', 'boxes'],
  location: ['location', 'loc', 'bin', 'warehouse', 'warehouse location', 'loc_id'],
  eanBarcode: ['ean barcode', 'barcode', 'ean', 'ean_barcode', 'upc', 'sku', 'barcode number', 'ean13'],
  productName: ['product name', 'product', 'description', 'item name', 'product_name', 'name', 'item']
};

/**
 * Normalizes the key of an object based on standard synonyms.
 * 
 * @param {string} rawKey 
 * @returns {string|null} Standardized key, or null if no match
 */
function getStandardKey(rawKey) {
  if (!rawKey) return null;
  const cleanKey = String(rawKey).toLowerCase().trim().replace(/[\s_-]+/g, ' ');
  
  for (const [standardKey, synonyms] of Object.entries(COLUMN_MAPPINGS)) {
    if (synonyms.includes(cleanKey) || synonyms.some(syn => cleanKey.startsWith(syn) || syn.startsWith(cleanKey))) {
      return standardKey;
    }
  }
  return null;
}

/**
 * Parses Excel (.xlsx, .xls) or CSV files into normalized JSON data.
 * 
 * @param {File} file - HTML5 File object
 * @returns {Promise<{data: Array, warnings: Array, summary: Object}>}
 */
export function parseStickerFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        if (workbook.SheetNames.length === 0) {
          reject(new Error("The uploaded file has no sheets."));
          return;
        }

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Parse rows as raw JSON objects
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
        
        if (rawRows.length === 0) {
          reject(new Error("The sheet is empty."));
          return;
        }

        // Process and normalize the data
        const normalizedData = [];
        const warnings = [];
        let totalStickers = 0;

        rawRows.forEach((row, index) => {
          const rowNum = index + 2; // Row number in Excel (header is 1, data starts at index 0 which is row 2)
          const normalizedRow = {
            poNumber: "",
            boxQuantity: 1,
            location: "N/A",
            eanBarcode: "",
            productName: "Unknown Product",
            raw: { ...row }
          };

          // Map raw keys to standard keys
          Object.keys(row).forEach(key => {
            const standardKey = getStandardKey(key);
            if (standardKey) {
              let value = row[key];
              
              if (standardKey === 'boxQuantity') {
                const parsedQty = parseInt(value, 10);
                normalizedRow.boxQuantity = !isNaN(parsedQty) && parsedQty > 0 ? parsedQty : 1;
              } else {
                normalizedRow[standardKey] = String(value).trim();
              }
            }
          });

          // Validate fields and gather warnings
          const rowWarnings = [];

          // 1. PO Number Validation
          if (!normalizedRow.poNumber) {
            rowWarnings.push(`Row ${rowNum}: PO Number is empty.`);
            normalizedRow.poNumber = "MISSING_PO";
          }

          // 2. Barcode Validation
          if (!normalizedRow.eanBarcode) {
            rowWarnings.push(`Row ${rowNum}: Barcode is empty.`);
          } else {
            const cleanBarcode = normalizedRow.eanBarcode.replace(/\s+/g, '');
            const autocompleted = autocompleteEAN(cleanBarcode);
            
            if (autocompleted) {
              if (cleanBarcode.length === 12) {
                rowWarnings.push(`Row ${rowNum}: Barcode was 12 digits. Automatically appended check digit: "${autocompleted}"`);
              }
              normalizedRow.eanBarcode = autocompleted;
              
              if (!isValidEAN13(autocompleted)) {
                rowWarnings.push(`Row ${rowNum}: Barcode "${autocompleted}" has an invalid EAN-13 checksum.`);
              }
            } else {
              // Check if it is a valid alphanumeric string for CODE-128 print fallback
              if (/^[a-zA-Z0-9\-_./\s]+$/.test(normalizedRow.eanBarcode)) {
                rowWarnings.push(`Row ${rowNum}: Barcode "${normalizedRow.eanBarcode}" is alphanumeric. It will print using CODE-128.`);
              } else {
                rowWarnings.push(`Row ${rowNum}: Barcode "${normalizedRow.eanBarcode}" is invalid (must be 12/13 numeric digits for EAN-13, or alphanumeric for CODE-128).`);
              }
            }
          }

          // 3. Product Name default check
          if (!normalizedRow.productName || normalizedRow.productName === "Unknown Product") {
            rowWarnings.push(`Row ${rowNum}: Product Name is missing.`);
          }

          // 4. Box Quantity Check
          if (normalizedRow.boxQuantity <= 0) {
            rowWarnings.push(`Row ${rowNum}: Box quantity was invalid, defaulted to 1.`);
          }

          totalStickers += normalizedRow.boxQuantity;
          normalizedRow.warnings = rowWarnings;
          normalizedRow.id = `po-${normalizedRow.poNumber}-row-${rowNum}-${Math.random().toString(36).substr(2, 5)}`;
          
          if (rowWarnings.length > 0) {
            warnings.push(...rowWarnings);
          }

          normalizedData.push(normalizedRow);
        });

        resolve({
          data: normalizedData,
          warnings,
          summary: {
            totalRows: rawRows.length,
            totalStickers,
            warningCount: warnings.length
          }
        });
      } catch (err) {
        reject(new Error("Error parsing file. Ensure it is a valid Excel or CSV sheet: " + err.message));
      }
    };

    reader.onerror = () => {
      reject(new Error("File reading failed."));
    };

    reader.readAsArrayBuffer(file);
  });
}
