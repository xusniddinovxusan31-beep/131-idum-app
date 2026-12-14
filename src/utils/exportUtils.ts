function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function escapeHtml(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportToExcelCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.toLowerCase().endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface PrintablePdfOptions {
  title: string;
  subtitle?: string;
  metaRows?: Array<{ label: string; value: string }>;
  headers: string[];
  rows: Array<Array<string | number | null | undefined>>;
}

export function exportToPrintablePdf(options: PrintablePdfOptions): void {
  const { title, subtitle, metaRows = [], headers, rows } = options;
  const nowStr = new Date().toLocaleString('uz-UZ');

  const metaHtml = metaRows
    .map(
      (m) =>
        `<div class="meta-item"><span class="meta-label">${escapeHtml(
          m.label
        )}:</span> <strong>${escapeHtml(m.value)}</strong></div>`
    )
    .join('');

  const theadHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const tbodyHtml = rows.length
    ? rows
        .map(
          (row, idx) =>
            `<tr class="${idx % 2 === 1 ? 'alt' : ''}">${row
              .map((cell) => `<td>${escapeHtml(cell)}</td>`)
              .join('')}</tr>`
        )
        .join('')
    : `<tr><td colspan="${Math.max(1, headers.length)}" class="empty">Ma'lumotlar mavjud emas</td></tr>`;

  const htmlDocument = `<!doctype html>
<html lang="uz">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} — 131-IDUM</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 16px;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #0A1E3D;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .badge {
      background: #0A1E3D;
      color: #F2BA1D;
      font-weight: 800;
      font-size: 13px;
      padding: 6px 10px;
      border-radius: 8px;
      letter-spacing: 0.04em;
    }
    h1 {
      margin: 0;
      font-size: 18px;
      color: #0A1E3D;
    }
    .subtitle {
      margin: 3px 0 0;
      font-size: 12px;
      color: #475569;
    }
    .stamp {
      text-align: right;
      font-size: 11px;
      color: #64748b;
    }
    .meta-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 14px;
      font-size: 12px;
    }
    .meta-label { color: #64748b; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th {
      background: #0A1E3D;
      color: #ffffff;
      text-align: left;
      padding: 8px 10px;
      font-weight: 700;
      border: 1px solid #0A1E3D;
    }
    td {
      padding: 7px 10px;
      border: 1px solid #cbd5e1;
      vertical-align: top;
    }
    tr.alt td { background: #f8fafc; }
    td.empty { text-align: center; color: #64748b; padding: 20px; }
    .footer {
      margin-top: 14px;
      font-size: 10.5px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">
        <span class="badge">131-IDUM</span>
        <h1>${escapeHtml(title)}</h1>
      </div>
      ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ''}
    </div>
    <div class="stamp">
      <div>Rasmiy elektron jurnal</div>
      <div>Yuklangan: ${escapeHtml(nowStr)}</div>
    </div>
  </div>
  ${metaHtml ? `<div class="meta-grid">${metaHtml}</div>` : ''}
  <table>
    <thead><tr>${theadHtml}</tr></thead>
    <tbody>${tbodyHtml}</tbody>
  </table>
  <div class="footer">
    <span>131-sonli Ixtisoslashtirilgan Davlat Umumta'lim Maktabi</span>
    <span>Jami yozuvlar: ${rows.length} ta</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    cleanup();
    return;
  }

  doc.open();
  doc.write(htmlDocument);
  doc.close();

  const win = iframe.contentWindow;
  win.onafterprint = cleanup;
  setTimeout(() => {
    try {
      win.focus();
      win.print();
    } finally {
      setTimeout(cleanup, 25000);
    }
  }, 250);
}

export function escapeExportHtml(value: string | number | null | undefined): string {
  return escapeHtml(value);
}

export function exportWordDocument(params: {
  filename: string;
  title: string;
  subtitle?: string;
  bodyHtml: string;
}): void {
  const safeTitle = escapeHtml(params.title);
  const safeSub = params.subtitle ? `<p style="color:#475569;font-size:11pt;margin:4px 0 12px;">${escapeHtml(params.subtitle)}</p>` : '';
  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  body { font-family: "Times New Roman", Georgia, serif; font-size: 11.5pt; color: #0f172a; line-height: 1.45; }
  h1 { font-size: 16pt; color: #0A1E3D; margin: 0 0 4px; }
  h2 { font-size: 13pt; color: #0A1E3D; margin: 14px 0 6px; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 10.5pt; }
  th { background-color: #0A1E3D; color: #ffffff; text-align: left; padding: 6px 8px; border: 1px solid #0A1E3D; }
  td { padding: 6px 8px; border: 1px solid #94a3b8; vertical-align: top; }
  .meta-box { background: #f8fafc; border: 1px solid #cbd5e1; padding: 8px 12px; margin-bottom: 12px; }
  .q-block { margin-bottom: 12px; page-break-inside: avoid; }
</style>
</head>
<body>
  <div style="border-bottom: 2px solid #0A1E3D; padding-bottom: 8px; margin-bottom: 12px;">
    <div style="font-size: 9.5pt; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">131-sonli Ixtisoslashtirilgan Davlat Umumta'lim Maktabi</div>
    <h1>${safeTitle}</h1>
    ${safeSub}
  </div>
  ${params.bodyHtml}
</body>
</html>`;

  const blob = new Blob(['\uFEFF' + wordHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = params.filename.toLowerCase().endsWith('.doc')
    ? params.filename
    : `${params.filename}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printOfficialHtmlDocument(params: {
  title: string;
  subtitle?: string;
  bodyHtml: string;
  landscape?: boolean;
}): void {
  const safeTitle = escapeHtml(params.title);
  const nowStr = new Date().toLocaleString('uz-UZ');
  const htmlDocument = `<!doctype html>
<html lang="uz">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle} — 131-IDUM</title>
  <style>
    @page { size: A4 ${params.landscape ? 'landscape' : 'portrait'}; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 12px;
      background: #ffffff;
      line-height: 1.45;
      font-size: 12px;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #0A1E3D;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .badge {
      display: inline-block;
      background: #0A1E3D;
      color: #F2BA1D;
      font-weight: 800;
      font-size: 12px;
      padding: 4px 8px;
      border-radius: 6px;
      margin-bottom: 4px;
    }
    h1 { margin: 2px 0 0; font-size: 18px; color: #0A1E3D; }
    h2 { margin: 14px 0 6px; font-size: 14px; color: #0A1E3D; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .subtitle { margin: 3px 0 0; font-size: 12px; color: #475569; }
    .stamp { text-align: right; font-size: 11px; color: #64748b; }
    .meta-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 14px;
    }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 11.5px; }
    th {
      background: #0A1E3D;
      color: #ffffff;
      text-align: left;
      padding: 7px 9px;
      border: 1px solid #0A1E3D;
    }
    td { padding: 7px 9px; border: 1px solid #cbd5e1; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    .q-block { margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px dashed #e2e8f0; page-break-inside: avoid; }
    .footer {
      margin-top: 16px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 10.5px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <div>
      <span class="badge">131-IDUM</span>
      <h1>${safeTitle}</h1>
      ${params.subtitle ? `<p class="subtitle">${escapeHtml(params.subtitle)}</p>` : ''}
    </div>
    <div class="stamp">
      <div>Rasmiy o‘quv hujjati</div>
      <div>${escapeHtml(nowStr)}</div>
    </div>
  </div>
  ${params.bodyHtml}
  <div class="footer">
    <span>131-sonli Ixtisoslashtirilgan Davlat Umumta'lim Maktabi</span>
    <span>Elektron ta'lim platformasi</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    cleanup();
    return;
  }

  doc.open();
  doc.write(htmlDocument);
  doc.close();

  const win = iframe.contentWindow;
  win.onafterprint = cleanup;
  setTimeout(() => {
    try {
      win.focus();
      win.print();
    } finally {
      setTimeout(cleanup, 25000);
    }
  }, 250);
}

