/**
 * Medicine bulk upload: read CSV / Excel (.xlsx) files in the browser and build the templates.
 * No third-party parser: .xlsx is a zip of XML, unpacked with the browser's DecompressionStream.
 */

export const MAX_IMPORT_ROWS = 5000;
export const IMPORT_BATCH_SIZE = 500; // server limit per request

export const MEDICINE_TYPES = ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Drops', 'Powder', 'Inhaler', 'Other'];
export const UNITS = ['Tablet', 'Capsule', 'Bottle', 'Tube', 'Piece', 'Strip', 'Vial'];

/** Template columns, in order. `aliases` are other header names accepted on upload. */
export const IMPORT_COLUMNS = [
  { field: 'medicineName', header: 'Medicine Name', required: true, aliases: ['name', 'medicine', 'drug name', 'product name', 'item name'], hint: 'As it should appear on bills', example: 'Paracetamol' },
  { field: 'genericName', header: 'Generic Name', aliases: ['generic', 'composition', 'salt', 'molecule'], hint: 'Composition / salt', example: 'Acetaminophen' },
  { field: 'brandName', header: 'Brand Name', aliases: ['brand'], hint: '', example: 'Dolo' },
  { field: 'category', header: 'Category', required: true, aliases: ['medicine category', 'group'], hint: 'New categories are created automatically', example: 'Pain Killers' },
  { field: 'manufacturer', header: 'Manufacturer', aliases: ['company', 'mfr', 'mfg', 'manufactured by', 'marketed by'], hint: 'Default: Generic Pharma', example: 'Micro Labs' },
  { field: 'supplierName', header: 'Supplier Name', aliases: ['supplier', 'vendor', 'vendor name', 'distributor'], hint: 'Registered supplier name (optional)', example: 'Cipla Pharma Distributors' },
  { field: 'medicineType', header: 'Medicine Type', aliases: ['type', 'form', 'dosage form'], hint: MEDICINE_TYPES.join(', ') + ' (default Tablet)', example: 'Tablet' },
  { field: 'strength', header: 'Strength', aliases: ['dose', 'potency'], hint: 'Default: 500mg', example: '650mg' },
  { field: 'unit', header: 'Unit', aliases: ['pack unit', 'uom', 'sale unit'], hint: UNITS.join(', ') + ' (default Strip)', example: 'Strip' },
  { field: 'sellingPrice', header: 'Selling Price', required: true, aliases: ['sale price', 'price', 'rate', 'selling rate'], hint: 'Per unit, more than 0', example: '28' },
  { field: 'mrp', header: 'MRP', aliases: ['max retail price', 'maximum retail price'], hint: 'Not below Selling Price (default: Selling Price)', example: '32' },
  { field: 'purchasePrice', header: 'Purchase Price', aliases: ['cost price', 'cost', 'ptr', 'purchase rate'], hint: 'Default: 0', example: '20' },
  { field: 'gst', header: 'GST %', aliases: ['gst', 'gst rate', 'tax', 'tax %', 'gst percent'], hint: '0 to 28 (default 12)', example: '12' },
  { field: 'hsnCode', header: 'HSN Code', aliases: ['hsn', 'hsn/sac', 'hsn sac'], hint: 'Default: 3004', example: '3004' },
  { field: 'barcode', header: 'Barcode', aliases: ['ean', 'upc', 'bar code'], hint: '', example: '8901234567890' },
  { field: 'minimumStock', header: 'Minimum Stock', aliases: ['min stock', 'reorder level', 'reorder', 'min qty'], hint: 'Whole number, low-stock alert level (default 50)', example: '100' },
  { field: 'status', header: 'Status', aliases: [], hint: 'Active or Inactive (default Active)', example: 'Active' },
  { field: 'description', header: 'Description', aliases: ['notes', 'remarks'], hint: '', example: 'Fever and mild pain' },
];

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const HEADER_LOOKUP = new Map();
IMPORT_COLUMNS.forEach((c) => [c.header, c.field, ...c.aliases].forEach((h) => HEADER_LOOKUP.set(norm(h), c.field)));

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

const BOM = String.fromCharCode(0xfeff); // byte-order mark: Excel then opens the CSV as UTF-8
const BOM_RE = new RegExp(`^${BOM}`);

/** UTF-8 if valid, else Windows-1252 (what Excel's plain "CSV" save uses). */
export const decodeText = (buffer) => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
};

/** RFC 4180 CSV -> array of rows. Detects comma, semicolon or tab from the header line. */
export const parseCsv = (input) => {
  const text = String(input).replace(BOM_RE, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const count = (d) => first.split(d).length - 1;
  const delim = [';', '\t'].reduce((best, d) => (count(d) > count(best) ? d : best), ',');

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"' && field === '') inQuotes = true;
    else if (c === delim) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
};

const csvCell = (v) => {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows) => BOM + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

// ---------------------------------------------------------------------------
// XLSX reading (first worksheet)
// ---------------------------------------------------------------------------

const openZip = (buffer) => {
  const dv = new DataView(buffer);
  const u8 = new Uint8Array(buffer);
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i -= 1) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('This is not a valid .xlsx file');
  const total = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const entries = new Map();
  const utf8 = new TextDecoder();
  for (let n = 0; n < total; n += 1) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('This .xlsx file is damaged');
    const nameLen = dv.getUint16(p + 28, true);
    const name = utf8.decode(u8.subarray(p + 46, p + 46 + nameLen)).replace(/^\//, '');
    entries.set(name.toLowerCase(), {
      method: dv.getUint16(p + 10, true),
      size: dv.getUint32(p + 20, true),
      offset: dv.getUint32(p + 42, true),
    });
    p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  const read = async (name) => {
    const e = entries.get(String(name).replace(/^\//, '').toLowerCase());
    if (!e) return null;
    const start = e.offset + 30 + dv.getUint16(e.offset + 26, true) + dv.getUint16(e.offset + 28, true);
    const data = u8.subarray(start, start + e.size);
    if (e.method === 0) return utf8.decode(data);
    if (e.method !== 8) throw new Error('This .xlsx file uses an unsupported compression');
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser cannot read Excel files. Save the sheet as CSV, or use a current Chrome, Edge or Firefox.');
    }
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(stream).text();
  };
  return { read };
};

const parseXml = (text) => {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This .xlsx file is damaged');
  return doc;
};
const byTag = (node, tag) => Array.from(node.getElementsByTagNameNS('*', tag));
const colIndex = (ref) => {
  const letters = String(ref).match(/^[A-Z]+/i)?.[0].toUpperCase() || '';
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

/** First worksheet of an .xlsx file -> array of rows (strings). */
export const readXlsx = async (buffer) => {
  const zip = openZip(buffer);

  let sheetPath = 'xl/worksheets/sheet1.xml';
  const workbookXml = await zip.read('xl/workbook.xml');
  const relsXml = await zip.read('xl/_rels/workbook.xml.rels');
  if (workbookXml && relsXml) {
    const sheet = byTag(parseXml(workbookXml), 'sheet')[0];
    const rid = sheet && (sheet.getAttribute('r:id') || sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    const rel = byTag(parseXml(relsXml), 'Relationship').find((r) => r.getAttribute('Id') === rid);
    const target = rel?.getAttribute('Target');
    if (target) sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
  }

  const shared = [];
  const sstXml = await zip.read('xl/sharedStrings.xml');
  if (sstXml) {
    for (const si of byTag(parseXml(sstXml), 'si')) {
      // Rich text has several <t>; phonetic hints (<rPh>) are not part of the value.
      shared.push(byTag(si, 't').filter((t) => t.parentNode?.localName !== 'rPh').map((t) => t.textContent).join(''));
    }
  }

  const sheetXml = await zip.read(sheetPath);
  if (!sheetXml) throw new Error('The workbook has no worksheet');
  const rows = [];
  byTag(parseXml(sheetXml), 'row').forEach((rowEl, i) => {
    const r = Number(rowEl.getAttribute('r')) || i + 1;
    const cells = [];
    byTag(rowEl, 'c').forEach((c, j) => {
      const ref = c.getAttribute('r');
      const col = ref ? colIndex(ref) : j;
      const type = c.getAttribute('t');
      const v = byTag(c, 'v')[0]?.textContent ?? '';
      let value;
      if (type === 's') value = shared[Number(v)] ?? '';
      else if (type === 'inlineStr') value = byTag(c, 't').map((t) => t.textContent).join('');
      else if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE';
      else value = v;
      cells[col] = value;
    });
    rows[r - 1] = Array.from(cells, (x) => x ?? '');
  });
  return Array.from(rows, (x) => x ?? []);
};

// ---------------------------------------------------------------------------
// Rows -> medicine records
// ---------------------------------------------------------------------------

/**
 * Sheet rows -> { records, ignoredColumns, missingColumns }.
 * The header is the first non-empty row; each record keeps its sheet row number.
 */
export const rowsToRecords = (rows) => {
  const headerIdx = rows.findIndex((r) => r.some((c) => String(c ?? '').trim() !== ''));
  if (headerIdx < 0) return { records: [], ignoredColumns: [], missingColumns: IMPORT_COLUMNS.filter((c) => c.required).map((c) => c.header) };
  const header = rows[headerIdx];
  const fieldAt = [];
  const ignoredColumns = [];
  const used = new Set();
  header.forEach((h, i) => {
    const label = String(h ?? '').trim();
    if (!label) return;
    const field = HEADER_LOOKUP.get(norm(label));
    if (field && !used.has(field)) {
      fieldAt[i] = field;
      used.add(field);
    } else ignoredColumns.push(label);
  });
  const missingColumns = IMPORT_COLUMNS.filter((c) => c.required && !used.has(c.field)).map((c) => c.header);

  const records = [];
  for (let i = headerIdx + 1; i < rows.length; i += 1) {
    const r = rows[i] || [];
    const rec = { rowNumber: i + 1 };
    let any = false;
    fieldAt.forEach((field, col) => {
      const v = String(r[col] ?? '').trim();
      if (v !== '') {
        rec[field] = v;
        any = true;
      }
    });
    if (any) records.push(rec);
  }
  return { records, ignoredColumns, missingColumns };
};

/** Same key the server uses to spot duplicates (name + strength + manufacturer, with defaults). */
export const recordKey = (r) =>
  [r.medicineName, r.strength || '500mg', r.manufacturer || 'Generic Pharma'].map((x) => String(x ?? '').trim().toLowerCase()).join('|');

/** Read a picked File -> { records, ignoredColumns, missingColumns }. */
export const readMedicineFile = async (file) => {
  const name = String(file?.name || '').toLowerCase();
  const buffer = await file.arrayBuffer();
  let rows;
  if (name.endsWith('.csv') || name.endsWith('.txt')) rows = parseCsv(decodeText(buffer));
  else if (name.endsWith('.xlsx')) rows = await readXlsx(buffer);
  else if (name.endsWith('.xls')) throw new Error('Old Excel (.xls) files are not supported. In Excel use File → Save As → Excel Workbook (.xlsx) or CSV.');
  else throw new Error('Choose a .xlsx or .csv file');
  return rowsToRecords(rows);
};

// ---------------------------------------------------------------------------
// Templates and reports
// ---------------------------------------------------------------------------

export const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const templateCsvBlob = () =>
  new Blob([toCsv([IMPORT_COLUMNS.map((c) => c.header)])], { type: 'text/csv;charset=utf-8' });

/** Rows that could not be imported, with their problem, in template columns (fix and re-upload). */
export const problemRowsCsvBlob = (items) =>
  new Blob(
    [
      toCsv([
        ['Sheet Row', 'Problem', ...IMPORT_COLUMNS.map((c) => c.header)],
        ...items.map(({ record, message }) => [record.rowNumber, message, ...IMPORT_COLUMNS.map((c) => record[c.field] ?? '')]),
      ]),
    ],
    { type: 'text/csv;charset=utf-8' }
  );

// Minimal .xlsx writer (stored zip entries) for the Excel template.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (u8) => {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i += 1) c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const zipStore = (files) => {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(12, 0x21, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(local.buffer, name, data);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint16(14, 0x21, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, data.length, true);
    cd.setUint32(24, data.length, true);
    cd.setUint16(28, name.length, true);
    cd.setUint32(42, offset, true);
    central.push(cd.buffer, name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((s, b) => s + b.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};

const xmlEsc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colName = (i) => {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const sheetRow = (r, values, style) =>
  `<row r="${r}">${values
    .map((v, i) => `<c r="${colName(i)}${r}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`)
    .join('')}</row>`;

const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const TEXT_FIELDS = new Set(['barcode', 'hsnCode', 'strength']); // keep leading zeros

/** Excel template: "Medicines" sheet (headers, dropdowns) + "Guide" sheet. */
export const templateXlsxBlob = () => {
  const cols = IMPORT_COLUMNS.map(
    (c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(12, c.header.length + 4)}"${TEXT_FIELDS.has(c.field) ? ' style="2"' : ''} customWidth="1"/>`
  ).join('');
  const listCol = (field) => colName(IMPORT_COLUMNS.findIndex((c) => c.field === field));
  const list = (field, values) =>
    `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${listCol(field)}2:${listCol(field)}${MAX_IMPORT_ROWS + 1}"><formula1>"${values.join(',')}"</formula1></dataValidation>`;
  const medicinesSheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${sheetRow(1, IMPORT_COLUMNS.map((c) => c.header), 1)}</sheetData><dataValidations count="3">${list('medicineType', MEDICINE_TYPES)}${list('unit', UNITS)}${list('status', ['Active', 'Inactive'])}</dataValidations></worksheet>`;

  const guideRows = [
    ['Column', 'Required', 'What to enter', 'Example'],
    ...IMPORT_COLUMNS.map((c) => [c.header, c.required ? 'Yes' : 'No', c.hint, c.example]),
    [],
    ['Fill the "Medicines" sheet, one medicine per row, and upload this file.'],
    ['A medicine already in the catalogue (same name, strength and manufacturer) is skipped, so uploading the same file again is safe.'],
  ];
  const guideSheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet ${NS}><cols><col min="1" max="1" width="18" customWidth="1"/><col min="2" max="2" width="10" customWidth="1"/><col min="3" max="3" width="60" customWidth="1"/><col min="4" max="4" width="18" customWidth="1"/></cols><sheetData>${guideRows
    .map((r, i) => sheetRow(i + 1, r, i === 0 ? 1 : 0))
    .join('')}</sheetData></worksheet>`;

  return zipStore([
    {
      name: '[Content_Types].xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    },
    {
      name: '_rels/.rels',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook ${NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Medicines" sheetId="1" r:id="rId1"/><sheet name="Guide" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    {
      name: 'xl/styles.xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet ${NS}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    },
    { name: 'xl/worksheets/sheet1.xml', text: medicinesSheet },
    { name: 'xl/worksheets/sheet2.xml', text: guideSheet },
  ]);
};
