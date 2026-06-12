const app = {
  state: {
    clients: [],
    settings: {},
    currentMonth: currentMonthStr()
  },

  async init() {
    try {
      [app.state.clients, app.state.settings] = await Promise.all([
        api.getClients(),
        api.getSettings()
      ]);
    } catch (e) {
      showToast('Грешка при свързване със сървъра. Стартиран ли е node server.js?', 'danger');
    }

    window.addEventListener('hashchange', () => {
      app.route(location.hash.slice(1));
    });

    app.route(location.hash.slice(1) || 'monthly');
  },

  route(page) {
    const valid = ['monthly', 'clients', 'history', 'settings'];
    if (!valid.includes(page)) page = 'monthly';

    document.querySelectorAll('.nav-link').forEach(a => {
      a.classList.toggle('active', a.dataset.page === page);
    });

    if (location.hash.slice(1) !== page) {
      history.replaceState(null, '', '#' + page);
    }

    const container = document.getElementById('app');
    switch (page) {
      case 'clients':  renderClients(container);  break;
      case 'history':  renderHistory(container);  break;
      case 'settings': renderSettings(container); break;
      default:         renderMonthly(container);  break;
    }
  },

  navigate(page) {
    location.hash = page;
  }
};

// ── Utilities ──────────────────────────────────────────────

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const BG_MONTHS = [
  'Януари','Февруари','Март','Април','Май','Юни',
  'Юли','Август','Септември','Октомври','Ноември','Декември'
];

function formatMonth(ym) {
  const [y, m] = ym.split('-');
  return `${BG_MONTHS[parseInt(m, 10) - 1]} ${y}`;
}

function prevMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return m === 1
    ? `${y - 1}-12`
    : `${y}-${String(m - 1).padStart(2, '0')}`;
}

function nextMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return m === 12
    ? `${y + 1}-01`
    : `${y}-${String(m + 1).padStart(2, '0')}`;
}

function fmt(n, decimals = 2) {
  return (parseFloat(n) || 0).toFixed(decimals);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, type = 'success') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

document.addEventListener('DOMContentLoaded', () => app.init());
