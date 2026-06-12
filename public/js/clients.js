function renderClients(container) {
  const clients = app.state.clients;

  container.innerHTML = `
    <h1 class="page-title">Клиенти</h1>

    <div class="card">
      <div class="card-title">Добавяне на нов клиент</div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Име на клиента</label>
          <input type="text" id="nc-name" class="form-input" placeholder="Иван Иванов">
        </div>
        <div class="form-group">
          <label class="form-label">Наем по подразбиране (€, без ДДС)</label>
          <input type="number" id="nc-rent" class="form-input" placeholder="500.00" min="0" step="0.01">
        </div>
      </div>
      <button class="btn btn-success" onclick="clientAdd()">+ Добавяне на клиент</button>
    </div>

    <div class="card">
      <div class="card-title">Списък с клиенти</div>
      ${clients.length === 0
        ? '<div class="empty-state">Все още няма добавени клиенти.</div>'
        : `<div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Клиент</th>
                  <th>Наем по подразбиране (€)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${clients.map((c, i) => `
                  <tr>
                    <td>
                      <input type="text" class="form-input" style="max-width:300px"
                             value="${esc(c.name)}"
                             onchange="clientUpdate(${i}, 'name', this.value)">
                    </td>
                    <td>
                      <input type="number" class="form-input" style="max-width:160px"
                             value="${c.defaultRent}" min="0" step="0.01"
                             onchange="clientUpdate(${i}, 'defaultRent', parseFloat(this.value)||0)">
                    </td>
                    <td class="text-right">
                      <button class="btn btn-danger btn-sm" onclick="clientDelete(${i})">Изтриване</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
           </div>`
      }
    </div>
  `;
}

async function clientAdd() {
  const name = document.getElementById('nc-name').value.trim();
  const rent = parseFloat(document.getElementById('nc-rent').value) || 0;

  if (!name) {
    showToast('Моля, въведете ime на клиента.', 'danger');
    return;
  }

  app.state.clients.push({ id: genId(), name, defaultRent: rent });
  await api.saveClients(app.state.clients);
  showToast('Клиентът е добавен успешно.');
  renderClients(document.getElementById('app'));
}

async function clientUpdate(i, field, value) {
  app.state.clients[i][field] = value;
  await api.saveClients(app.state.clients);
}

async function clientDelete(i) {
  const name = app.state.clients[i].name;
  if (!confirm(`Изтриване на клиент „${name}"?\n\nТова не изтрива историческите данни за него.`)) return;
  app.state.clients.splice(i, 1);
  await api.saveClients(app.state.clients);
  showToast('Клиентът е изтрит.');
  renderClients(document.getElementById('app'));
}
