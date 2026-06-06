import * as XLSX from 'xlsx';

/**
 * Generates and downloads a native Excel (.xlsx) PO template.
 * Excel files are preferred because they open in separate columns
 * regardless of the user's regional delimiter settings.
 */
export function downloadExcelTemplate() {
  const headers = [
    ["PO Number", "Box Quantity", "Location", "EAN Barcode", "Product Name"],
    ["P4143230", 17, "BLR-SS-MH-SUMADHURA", "4006381333931", "Rapid-5 Unit Box"],
    ["PO-2026-B102", 5, "LOC-B12", "4006381333948", "LED Desk Lamp"]
  ];
  
  const worksheet = XLSX.utils.aoa_to_sheet(headers);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sticker Template");
  
  // Triggers browser download
  XLSX.writeFile(workbook, "po_sticker_template.xlsx");
}

/**
 * Generates and downloads a standard CSV template as fallback.
 */
export function downloadCSVTemplate() {
  const headers = "PO Number,Box Quantity,Location,EAN Barcode,Product Name\n";
  const rows = "P4143230,17,BLR-SS-MH-SUMADHURA,4006381333931,Rapid-5 Unit Box\nPO-2026-B102,5,LOC-B12,4006381333948,LED Desk Lamp\n";
  
  const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", "po_sticker_template.csv");
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
