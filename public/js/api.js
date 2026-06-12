const api = {
  async _get(url) {
    const r = await fetch(url);
    if (!r.ok) {
      if (r.status === 404) return null;
      throw new Error(`HTTP ${r.status}`);
    }
    return r.json();
  },

  async _post(url, body) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },

  getClients:   ()       => api._get('/api/clients'),
  saveClients:  (data)   => api._post('/api/clients', data),

  getSettings:  ()       => api._get('/api/settings'),
  saveSettings: (data)   => api._post('/api/settings', data),

  getMonths:    ()       => api._get('/api/months'),
  getMonth:     (month)  => api._get(`/api/months/${month}`),
  saveMonth:    (month, data) => api._post(`/api/months/${month}`, data)
};
