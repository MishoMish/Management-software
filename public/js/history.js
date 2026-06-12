async function renderHistory(container) {
  container.innerHTML = '<div class="loading">Зареждане…</div>';

  const months = await api.getMonths();

  if (months.length === 0) {
    container.innerHTML = `
      <h1 class="page-title">История</h1>
      <div class="card">
        <div class="empty-state">Все още няма запазени месеци.</div>
      </div>
    `;
    return;
  }

  // Load summaries for all months
  const summaries = await Promise.all(months.map(async m => {
    const data = await api.getMonth(m);
    const clientCount = data?.clients?.length || 0;
    const totalSum = data?.clients?.reduce((s, c) => s + (c.total || 0), 0) || 0;
    return { month: m, clientCount, totalSum };
  }));

  container.innerHTML = `
    <h1 class="page-title">История</h1>

    <div class="card">
      <div class="card-title">Запазени месеци (${months.length})</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Месец</th>
              <th class="text-right">Брой клиенти</th>
              <th class="text-right">Общо с ДДС (€)</th>
              <th class="text-right">Действия</th>
            </tr>
          </thead>
          <tbody>
            ${summaries.map(s => `
              <tr>
                <td><strong>${formatMonth(s.month)}</strong></td>
                <td class="text-right">${s.clientCount}</td>
                <td class="text-right">${fmt(s.totalSum)}</td>
                <td class="text-right">
                  <button class="btn btn-primary btn-sm"
                          onclick="historyOpen('${s.month}')">Преглед / Редакция</button>
                  <button class="btn btn-secondary btn-sm"
                          onclick="historyExportPDF('${s.month}')">PDF</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function historyOpen(m) {
  app.navigate('monthly');
  renderMonthly(document.getElementById('app'), m);
}

async function historyExportPDF(m) {
  const data = await api.getMonth(m);
  if (data) {
    exportAllPDF(data, app.state.settings);
  } else {
    showToast('Данните за този месец не могат да бъдат заредени.', 'danger');
  }
}
