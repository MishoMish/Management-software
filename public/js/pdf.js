const INV_STYLES = `
  @page { margin: 15mm; size: A4 portrait; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; background: #f0f4f8; }

  .toolbar {
    background: #1e40af; color: #fff;
    padding: 10px 20px; display: flex; align-items: center; gap: 12px;
    position: fixed; top: 0; left: 0; right: 0; z-index: 999;
    font-size: 14px;
  }
  .toolbar span { flex: 1; }
  .toolbar button {
    padding: 7px 18px; border: none; border-radius: 6px;
    cursor: pointer; font-weight: bold; font-size: 14px;
  }
  .btn-print { background: #fff; color: #1e40af; }
  .btn-close  { background: rgba(255,255,255,.18); color: #fff; }

  .pages { margin-top: 56px; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 16px; }

  .page {
    background: #fff;
    width: 210mm;
    min-height: 260mm;
    padding: 20mm;
    page-break-after: always;
  }
  .page:last-child { page-break-after: auto; }

  /* Header */
  .inv-head {
    display: flex; justify-content: space-between; align-items: flex-start;
    border-bottom: 3px solid #1e40af; padding-bottom: 8mm; margin-bottom: 7mm;
  }
  .company { font-size: 20pt; font-weight: bold; color: #1e40af; }
  .inv-label { font-size: 14pt; font-weight: bold; color: #475569; text-align: right; }
  .inv-month { font-size: 11pt; color: #64748b; }

  /* Meta */
  .inv-meta { font-size: 11pt; margin-bottom: 7mm; }
  .inv-meta tr td:first-child { color: #64748b; width: 30mm; padding-right: 4mm; padding-bottom: 2mm; }
  .inv-meta tr td:last-child { font-weight: bold; }

  /* Items table */
  .items { width: 100%; border-collapse: collapse; font-size: 11pt; margin-bottom: 7mm; }
  .items thead tr { background: #1e40af; color: #fff; }
  .items thead td { padding: 4mm 5mm; font-weight: bold; }
  .items tbody tr { border-bottom: 1px solid #e2e8f0; }
  .items tbody td { padding: 3.5mm 5mm; }
  .items tbody tr:nth-child(even) { background: #f8fafc; }
  .items .amt { text-align: right; white-space: nowrap; }
  .items .split-row td { font-style: italic; color: #64748b; background: #fefce8; }
  .items tfoot td { font-weight: bold; background: #f1f5f9; padding: 3mm 5mm; }

  /* Totals box */
  .totals { margin-left: auto; width: 190px; font-size: 11pt; }
  .totals .row { display: flex; justify-content: space-between; padding: 2.5mm 4mm; border-bottom: 1px solid #e2e8f0; }
  .totals .row.final { background: #1e40af; color: #fff; font-weight: bold; font-size: 13pt; padding: 3mm 4mm; }

  @media print {
    body { background: #fff; }
    .toolbar { display: none !important; }
    .pages { margin-top: 0; padding: 0; gap: 0; }
    .page { box-shadow: none; }
  }
`;

function buildPage(client, month, elec, settings) {
  const vatRate    = settings.vatRate || 20;
  const priceKwh   = parseFloat(elec.pricePerKwhEur) || 0;
  const kwh        = parseFloat(client.electricityKwh) || 0;
  const split      = parseFloat(client.electricitySplit) || 0;
  const splitTotal = (md?.clients?.length || 1) * split;
  const n          = md?.clients?.length || 1;

  const splitRow = split > 0.005
    ? `<tr class="split-row">
         <td><em>Разпределена разлика (${fmt(splitTotal)} € ÷ ${n} клиента)</em></td>
         <td class="amt"><em>${fmt(split)}</em></td>
       </tr>`
    : '';

  return `
    <div class="page">
      <div class="inv-head">
        <div>
          <div class="company">${esc(settings.companyName || 'ТПК „ЩАСТИЕ"')}</div>
        </div>
        <div>
          <div class="inv-label">ФАКТУРА</div>
          <div class="inv-month">${formatMonth(month)}</div>
        </div>
      </div>

      <table class="inv-meta">
        <tr><td>Клиент:</td><td>${esc(client.name)}</td></tr>
        <tr><td>Месец:</td><td>${formatMonth(month)}</td></tr>
      </table>

      <table class="items">
        <thead>
          <tr>
            <td>Описание</td>
            <td class="amt">Сума (€)</td>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Наем</td>
            <td class="amt">${fmt(client.rent)}</td>
          </tr>
          <tr>
            <td>Вода</td>
            <td class="amt">${fmt(client.water)}</td>
          </tr>
          <tr>
            <td>Електричество${kwh > 0
              ? ` (${fmt(kwh, 0)} кВт⋅ч × ${fmt(priceKwh, 4)} €/кВт⋅ч)`
              : ''}</td>
            <td class="amt">${fmt(client.electricityBase)}</td>
          </tr>
          ${splitRow}
        </tbody>
        <tfoot>
          <tr>
            <td>Общо Електричество</td>
            <td class="amt">${fmt(client.electricityCost)}</td>
          </tr>
        </tfoot>
      </table>

      <div class="totals">
        <div class="row"><span>Общо без ДДС:</span><span>${fmt(client.subtotal)} €</span></div>
        <div class="row"><span>ДДС (${vatRate}%):</span><span>${fmt(client.vat)} €</span></div>
        <div class="row final"><span>ОБЩО:</span><span>${fmt(client.total)} €</span></div>
      </div>
    </div>
  `;
}

function openPrintWindow(pagesHtml, title) {
  const win = window.open('', '_blank');
  if (!win) {
    showToast('Браузърът блокира нов прозорец. Разрешете изскачащи прозорци за тази страница.', 'warning');
    return;
  }
  win.document.write(`<!DOCTYPE html>
<html lang="bg">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>${INV_STYLES}</style>
</head>
<body>
  <div class="toolbar">
    <span>📄 ${title}</span>
    <button class="btn-print" onclick="window.print()">🖨️ Запази като PDF / Печат</button>
    <button class="btn-close" onclick="window.close()">✕ Затвори</button>
  </div>
  <div class="pages">${pagesHtml}</div>
</body>
</html>`);
  win.document.close();
  win.focus();
}

function exportClientPDF(client, month, elec, settings) {
  const html  = buildPage(client, month, elec, settings);
  const title = `${month} — ${client.name}`;
  openPrintWindow(html, title);
}

function exportAllPDF(monthData, settings) {
  if (!monthData.clients?.length) {
    showToast('Няма клиенти за експорт.', 'warning');
    return;
  }
  const html  = monthData.clients.map(c => buildPage(c, monthData.month, monthData.electricity, settings)).join('');
  const title = `${monthData.month} — Всички клиенти`;
  openPrintWindow(html, title);
}
