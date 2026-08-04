import ExcelJS from 'exceljs';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Convert an Excel serial date (1900 date system) to a JavaScript Date.
 * HKU's exported timetable stores START DATE/END DATE as serial numbers
 * even when the cells are displayed as dates in Excel.
 */
export const excelSerialToDate = (serial) => {
  if (typeof serial !== 'number' || !Number.isFinite(serial)) return null;
  return new Date(Date.UTC(1899, 11, 30) + serial * MS_PER_DAY);
};

/** Convert an Excel fraction of a day to an HH:MM time string. */
export const excelSerialToTime = (serial) => {
  if (typeof serial !== 'number' || !Number.isFinite(serial)) return null;
  const totalMinutes = Math.round((serial - Math.floor(serial)) * 24 * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};


/**
 * Convert worksheet to JSON format
 * @param {ExcelJS.Worksheet} worksheet - The worksheet to convert
 * @returns {Array} - Array of row objects
 */
const worksheetToJSON = (worksheet) => {
  const rows = [];
  let headers = [];
  
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      // First row is headers - use text values
      row.eachCell((cell, colNumber) => {
        headers[colNumber - 1] = String(cell.value || '');
      });
    } else {
      // Data rows - access cells directly to get proper values
      const obj = {};
      row.eachCell((cell, colNumber) => {
        const header = headers[colNumber - 1];
        if (!header) return;
        
        let value = cell.value;
        
        // Handle formula cells - use the result value
        if (value && typeof value === 'object' && 'result' in value) {
          value = value.result;
        }
        
        const isDateColumn = /DATE/i.test(header);
        const isTimeColumn = /TIME/i.test(header);

        // For date columns, Excel may provide a serial number instead of a Date object.
        if (isDateColumn && typeof value === 'number') {
          value = excelSerialToDate(value);
        }

        // Time cells in HKU's export are fractions of a day (e.g. 0.625 = 15:00).
        if (isTimeColumn && typeof value === 'number') {
          value = excelSerialToTime(value);
        }

        // For time columns, check if it's a Date object and extract time in HH:MM format
        // This avoids timezone issues with Excel's date serial numbers
        if (value instanceof Date && (header.includes('TIME') || header.includes('TIME'))) {
          // Store as HH:MM string to avoid timezone confusion
          const hours = value.getUTCHours();
          const minutes = value.getUTCMinutes();
          obj[header] = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        } else if (value instanceof Date) {
          // Keep other Date objects (like dates) as-is
          obj[header] = value;
        } else {
          obj[header] = value !== null && value !== undefined ? String(value) : '';
        }
      });
      rows.push(obj);
    }
  });
  
  return rows;
};



/**
 * Convert an Excel file to JSON format
 * @param {File} file - The Excel file to convert
 * @param {number} sheetIndex - The sheet index to convert (default: 0)
 * @returns {Promise<Array>} - Array of row objects
 */
export const excelToJSON = async (file, sheetIndex = 0) => {
  const workbook = new ExcelJS.Workbook();
  const arrayBuffer = await file.arrayBuffer();
  await workbook.xlsx.load(arrayBuffer);
  
  const worksheet = workbook.worksheets[sheetIndex];
  if (!worksheet) {
    throw new Error(`Sheet at index ${sheetIndex} not found`);
  }
  
  return worksheetToJSON(worksheet);
};

/**
 * Load the default Excel file from public folder
 * @param {string} path - Path to the Excel file
 * @returns {Promise<{csv: string, json: Array}>} - Object with CSV and JSON data
 */
export const loadDefaultExcel = async (path) => {
  try {
    const response = await fetch(path);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    
    if (arrayBuffer.byteLength === 0) {
      throw new Error('File is empty');
    }
    
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);
    
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('No worksheets found in the file');
    }
    
    const json = worksheetToJSON(worksheet);
    
    return { json };
  } catch (error) {
    console.error('Error loading default Excel file:', error);
    throw error;
  }
};
