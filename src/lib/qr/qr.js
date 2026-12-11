/** Thin wrapper over the QR encoder — matrix only, rendering lives in components. */
import qrcode from 'qrcode-generator';

export function qrMatrix(text, ecc = 'M') {
  const qr = qrcode(0, ecc);
  qr.addData(String(text), 'Byte');
  qr.make();
  const size = qr.getModuleCount();
  const rows = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) row.push(qr.isDark(r, c));
    rows.push(row);
  }
  return { size, rows };
}

/** SVG path string for the dark modules (one path, fast to render). */
export function qrPath(text, ecc = 'M') {
  const { size, rows } = qrMatrix(text, ecc);
  let d = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (rows[r][c]) d += `M${c} ${r}h1v1h-1z`;
    }
  }
  return { size, path: d };
}
