function renderSettings(container) {
  const s = app.state.settings;

  container.innerHTML = `
    <h1 class="page-title">Настройки</h1>

    <div class="card">
      <div class="card-title">Фирмени данни</div>
      <div class="form-group" style="max-width:420px">
        <label class="form-label">Наименование на фирмата</label>
        <input type="text" id="s-company" class="form-input" value="${esc(s.companyName || '')}">
        <div class="form-hint">Показва се в горната лента и в PDF фактурите</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">ДДС</div>
      <div class="form-group" style="max-width:220px">
        <label class="form-label">ДДС ставка (%)</label>
        <input type="number" id="s-vat" class="form-input" value="${s.vatRate ?? 20}"
               min="0" max="100" step="1">
        <div class="form-hint">По подразбиране: 20%</div>
      </div>
    </div>

    <button class="btn btn-success btn-lg" onclick="settingsSave()">💾 Запазване на настройките</button>
  `;
}

async function settingsSave() {
  const vatRate    = parseFloat(document.getElementById('s-vat').value);
  const companyName = document.getElementById('s-company').value.trim();

  if (isNaN(vatRate) || vatRate < 0 || vatRate > 100) {
    showToast('Невалидна ДДС ставка. Въведете число между 0 и 100.', 'danger');
    return;
  }

  app.state.settings = { ...app.state.settings, vatRate, companyName };
  await api.saveSettings(app.state.settings);
  showToast('Настройките са запазени успешно.');
}
