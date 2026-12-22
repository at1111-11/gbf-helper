// Saves settings in the extension's local storage (falls back to localStorage outside the extension).
(function (root) {
  const KEY = 'gbfHelper';
  const hasChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

  async function load() {
    try {
      if (hasChrome) return (await chrome.storage.local.get(KEY))[KEY] || {};
      return read(localStorage.getItem(KEY));
    } catch (e) {
      store.failed = true;
      return {};
    }
  }

  // Website only: text that cannot be read is kept under another name before a fresh start overwrites it.
  function read(text) {
    try {
      const value = JSON.parse(text || '{}');
      if (value && typeof value === 'object') return value;
    } catch (e) { /* handled below */ }
    localStorage.setItem(KEY + '-broken', text);
    return {};
  }

  async function save(state) {
    if (store.failed) return; // what is saved could not be read, so it must not be replaced
    try {
      if (hasChrome) await chrome.storage.local.set({ [KEY]: state });
      else localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      // Saving can fail in unusual browser states; the panel keeps working with what is in memory.
    }
  }

  // Calls back with the saved state whenever it changes (including from a panel in another window).
  function onChange(callback) {
    if (!hasChrome) {
      // Website: another tab saved. A sleeping tab can miss the notice, so it also looks when it is shown again.
      const look = text => { if (text) callback(read(text)); };
      root.addEventListener('storage', e => { if (e.key === KEY) look(e.newValue); });
      const wake = () => { if (document.visibilityState === 'visible') { try { look(localStorage.getItem(KEY)); } catch (e) { /* storage is blocked */ } } };
      document.addEventListener('visibilitychange', wake);
      root.addEventListener('pageshow', e => { if (e.persisted) wake(); });
      return;
    }
    if (!chrome.storage.onChanged) return;
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[KEY]) callback(changes[KEY].newValue || {});
    });
  }

  // echoes: this page's own saves come back through onChange too (extension only).
  const store = { load, save, onChange, echoes: !!hasChrome, failed: false };
  root.GBF_STORE = store;
})(globalThis);
