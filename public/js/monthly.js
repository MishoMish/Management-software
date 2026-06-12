// Working data for the currently displayed month
let md = null; // { month, electricity: {...}, clients: [...] }

async function renderMonthly(container, month) {
  const m = month || app.state.currentMonth;
  app.state.currentMonth = m;

  container.innerHTML = '<div class="loading">Зареждане…</div>';

  const saved = await api.getMonth(m);

  md = {
    month: m,
    electricity: {
      totalBillExclVat: saved?.electricity?.totalBillExclVat ?? '',
      pricePerKwhEur:   saved?.electricity?.pricePerKwhEur   ?? ''
    },
    clients: app.state.clients.map(client => {
      const s = saved?.clients?.find(c => c.clientId === client.id);
      return {
        clientId:        client.id,
        name:            client.name,
        rent:            s?.rent           ?? client.defaultRent,
        water:           s?.water          ?? '',
        electricityKwh:  s?.electricityKwh ?? '',
        electricityBase: 0,
        electricitySplit: 0,
        electricityCost: 0,
        subtotal:        0,
        vat:             0,
        total:           0
      };
    })
  };

  recalcAll();
  renderMonthlyUI(container);
}

function renderMonthlyUI(container) {
  const m       = md.month;
  const e       = md.electricity;
  const vatRate = app.state.settings.vatRate || 20;
  const clients = md.clients;

  container.innerHTML = `
    <div class="month-nav">
      <button class="btn btn-secondary" onclick="monthNav('prev')">← Предишен</button>
      <div class="month-nav-title">${formatMonth(m)}</div>
      <button class="btn btn-secondary" onclick="monthNav('next')">Следващ →</button>
    </div>

    <div class="card">
      <div class="card-title">⚡ Електричество — общи данни за ${formatMonth(m)}</div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Обща сметка за тока (без ДДС) — €</label>
          <input type="number" id="e-total" class="form-input"
                 value="${esc(e.totalBillExclVat)}" placeholder="0.00" min="0" step="0.01"
                 oninput="elecChange('totalBillExclVat', this.value)">
          <div class="form-hint">Сумата от сметката, без ДДС</div>
        </div>
        <div class="form-group">
          <label class="form-label">Цена на кВт⋅ч — €</label>
          <input type="number" id="e-price" class="form-input"
                 value="${esc(e.pricePerKwhEur)}" placeholder="0.0000" min="0" step="0.0001"
                 oninput="elecChange('pricePerKwhEur', this.value)">
          <div class="form-hint">Цена за един кВт⋅ч в евро</div>
        </div>
      </div>
      <div id="elec-check"></div>
    </div>

    <div class="card">
      <div class="card-title">Клиенти — ${formatMonth(m)}</div>
      ${clients.length === 0
        ? `<div class="empty-state">
             Няма клиенти. Добавете ги от
             <a href="#clients" onclick="app.navigate('clients')">Клиенти</a>.
           </div>`
        : `<div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Клиент</th>
                  <th class="text-right">Наем (€)</th>
                  <th class="text-right">Вода (€)</th>
                  <th class="text-right">кВт⋅ч</th>
                  <th class="text-right">Ел-во (€)</th>
                  <th class="text-right">Без ДДС (€)</th>
                  <th class="text-right">ДДС ${vatRate}% (€)</th>
                  <th class="text-right">ОБЩО (€)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="clients-tbody">
                ${clients.map((c, i) => clientRow(c, i)).join('')}
              </tbody>
              <tfoot>
                <tr id="foot-row">${footRow()}</tr>
              </tfoot>
            </table>
           </div>`
      }
    </div>

    <div class="section-actions">
      <button class="btn btn-success btn-lg" onclick="monthSave()">💾 Запазване</button>
      ${clients.length > 0
        ? `<button class="btn btn-primary btn-lg" onclick="monthExportAll()">📄 PDF — всички клиенти</button>`
        : ''}
    </div>
  `;

  renderElecCheck();
}

function clientRow(c, i) {
  const hasExtra = (c.electricitySplit || 0) > 0.005;
  const elecCell = hasExtra
    ? `<span title="По кВт⋅ч: ${fmt(c.electricityBase)} € + разлика: ${fmt(c.electricitySplit)} €">${fmt(c.electricityCost)} *</span>`
    : fmt(c.electricityCost);

  return `
    <tr>
      <td><strong>${esc(c.name)}</strong></td>
      <td class="text-right">
        <input type="number" class="t-input wide" value="${c.rent}"
               min="0" step="0.01"
               oninput="clientField(${i},'rent',this.value)">
      </td>
      <td class="text-right">
        <input type="number" class="t-input wide" value="${c.water}"
               min="0" step="0.01" placeholder="0.00"
               oninput="clientField(${i},'water',this.value)">
      </td>
      <td class="text-right">
        <input type="number" class="t-input" value="${c.electricityKwh}"
               min="0" step="1" placeholder="0"
               oninput="clientField(${i},'electricityKwh',this.value)">
      </td>
      <td class="text-right" id="c-elec-${i}">${elecCell}</td>
      <td class="text-right" id="c-sub-${i}">${fmt(c.subtotal)}</td>
      <td class="text-right" id="c-vat-${i}">${fmt(c.vat)}</td>
      <td class="text-right" id="c-tot-${i}"><strong>${fmt(c.total)}</strong></td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="monthExportOne(${i})">PDF</button>
      </td>
    </tr>
  `;
}

function footRow() {
  const t = totals();
  return `
    <td><strong>Общо</strong></td>
    <td class="text-right" id="f-rent">${fmt(t.rent)}</td>
    <td class="text-right" id="f-water">${fmt(t.water)}</td>
    <td class="text-right" id="f-kwh">${fmt(t.kwh, 0)}</td>
    <td class="text-right" id="f-elec">${fmt(t.elec)}</td>
    <td class="text-right" id="f-sub">${fmt(t.sub)}</td>
    <td class="text-right" id="f-vat">${fmt(t.vat)}</td>
    <td class="text-right" id="f-tot"><strong>${fmt(t.tot)}</strong></td>
    <td></td>
  `;
}

function totals() {
  return md.clients.reduce((a, c) => ({
    rent:  a.rent  + (parseFloat(c.rent)           || 0),
    water: a.water + (parseFloat(c.water)          || 0),
    kwh:   a.kwh   + (parseFloat(c.electricityKwh) || 0),
    elec:  a.elec  + (c.electricityCost            || 0),
    sub:   a.sub   + (c.subtotal                   || 0),
    vat:   a.vat   + (c.vat                        || 0),
    tot:   a.tot   + (c.total                      || 0)
  }), { rent:0, water:0, kwh:0, elec:0, sub:0, vat:0, tot:0 });
}

function recalcAll() {
  const pricePerKwh = parseFloat(md.electricity.pricePerKwhEur)   || 0;
  const totalBill   = parseFloat(md.electricity.totalBillExclVat)  || 0;
  const vr          = (app.state.settings.vatRate || 20) / 100;
  const n           = md.clients.length;

  // Base electricity cost per client (kWh × price)
  const totalBase = md.clients.reduce((s, c) =>
    s + (parseFloat(c.electricityKwh) || 0) * pricePerKwh, 0);

  // Uncovered remainder split equally — only when a bill total is entered
  const remainder     = totalBill > 0 ? Math.max(0, totalBill - totalBase) : 0;
  const splitPerClient = n > 0 ? remainder / n : 0;

  // Store on electricity object so PDF and check can read it
  md.electricity.totalBase      = totalBase;
  md.electricity.remainder      = remainder;
  md.electricity.splitPerClient = splitPerClient;

  md.clients.forEach(c => {
    const kwh   = parseFloat(c.electricityKwh) || 0;
    const rent  = parseFloat(c.rent)  || 0;
    const water = parseFloat(c.water) || 0;

    c.electricityBase  = kwh * pricePerKwh;
    c.electricitySplit = splitPerClient;
    c.electricityCost  = c.electricityBase + splitPerClient;
    c.subtotal = rent + water + c.electricityCost;
    c.vat      = c.subtotal * vr;
    c.total    = c.subtotal + c.vat;
  });
}

function renderElecCheck() {
  const el = document.getElementById('elec-check');
  if (!el) return;

  const bill      = parseFloat(md.electricity.totalBillExclVat) || 0;
  const totalBase = md.electricity.totalBase      || 0;
  const remainder = md.electricity.remainder      || 0;
  const split     = md.electricity.splitPerClient || 0;
  const n         = md.clients.length;

  if (bill === 0) { el.innerHTML = ''; return; }

  const overrun = totalBase - bill;

  if (overrun > 0.01) {
    el.innerHTML = `<div class="elec-check warn">
      ⚠ Сумата по кВт⋅ч (${fmt(totalBase)} €) надвишава сметката (${fmt(bill)} €) с ${fmt(overrun)} €. Проверете данните.
    </div>`;
    return;
  }

  if (remainder > 0.005) {
    el.innerHTML = `<div class="elec-check ok">
      ✓ По кВт⋅ч: <strong>${fmt(totalBase)} €</strong> &nbsp;|&nbsp;
      Неразпределена сума: <strong>${fmt(remainder)} €</strong>
      → разпределена между ${n} клиента: по <strong>${fmt(split)} €</strong> добавени към ел-вото на всеки
    </div>`;
  } else {
    el.innerHTML = `<div class="elec-check ok">
      ✓ Сумата по кВт⋅ч (${fmt(totalBase)} €) съвпада с общата сметка (${fmt(bill)} €).
    </div>`;
  }
}

function elecChange(field, val) {
  md.electricity[field] = val === '' ? '' : parseFloat(val) || 0;
  recalcAll();
  refreshAllRows();
  renderElecCheck();
}

function clientField(i, field, val) {
  md.clients[i][field] = val === '' ? '' : parseFloat(val) || 0;
  recalcAll();
  refreshRow(i);
  refreshFoot();
  renderElecCheck();
}

function refreshRow(i) {
  const c  = md.clients[i];
  const el = id => document.getElementById(id);
  const hasExtra = (c.electricitySplit || 0) > 0.005;
  const elecCell = hasExtra
    ? `<span title="По кВт⋅ч: ${fmt(c.electricityBase)} € + разлика: ${fmt(c.electricitySplit)} €">${fmt(c.electricityCost)} *</span>`
    : fmt(c.electricityCost);

  if (el(`c-elec-${i}`)) el(`c-elec-${i}`).innerHTML = elecCell;
  if (el(`c-sub-${i}`))  el(`c-sub-${i}`).textContent  = fmt(c.subtotal);
  if (el(`c-vat-${i}`))  el(`c-vat-${i}`).textContent  = fmt(c.vat);
  if (el(`c-tot-${i}`))  el(`c-tot-${i}`).innerHTML     = `<strong>${fmt(c.total)}</strong>`;
}

function refreshAllRows() {
  md.clients.forEach((_, i) => refreshRow(i));
  refreshFoot();
}

function refreshFoot() {
  const fr = document.getElementById('foot-row');
  if (fr) fr.innerHTML = footRow();
}

function monthNav(dir) {
  const m = dir === 'prev' ? prevMonth(app.state.currentMonth) : nextMonth(app.state.currentMonth);
  renderMonthly(document.getElementById('app'), m);
}

async function monthSave() {
  recalcAll();
  const data = {
    month: md.month,
    electricity: {
      totalBillExclVat: parseFloat(md.electricity.totalBillExclVat) || 0,
      pricePerKwhEur:   parseFloat(md.electricity.pricePerKwhEur)   || 0,
      splitPerClient:   md.electricity.splitPerClient || 0,
      remainder:        md.electricity.remainder      || 0
    },
    clients: md.clients.map(c => ({
      clientId:         c.clientId,
      name:             c.name,
      rent:             parseFloat(c.rent)           || 0,
      water:            parseFloat(c.water)          || 0,
      electricityKwh:   parseFloat(c.electricityKwh) || 0,
      electricityBase:  c.electricityBase  || 0,
      electricitySplit: c.electricitySplit || 0,
      electricityCost:  c.electricityCost  || 0,
      subtotal:         c.subtotal || 0,
      vat:              c.vat      || 0,
      total:            c.total    || 0
    }))
  };
  await api.saveMonth(md.month, data);
  showToast('Данните са запазени успешно.');
}

function monthExportOne(i) {
  exportClientPDF(md.clients[i], md.month, md.electricity, app.state.settings);
}

function monthExportAll() {
  exportAllPDF(md, app.state.settings);
}
