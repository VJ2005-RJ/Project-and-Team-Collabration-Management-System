'use strict';

/**
 * ProjectHub - HTTP Client Layer (XMLHttpRequest + Fetch API + jQuery AJAX + JSON Server fallback)
 * Automatically detects whether JSON Server (http://localhost:3001) is running.
 * Falls back transparently to localStorage when opened via static server or file://.
 */

const API_BASE_URL = 'http://localhost:3001';

const ProjectHubAPI = (() => {
  let mode = 'localStorage';
  let probed = false;

  function updateSyncBadge() {
    const chip = document.getElementById('syncModeChip');
    if (!chip) return;
    if (mode === 'json-server') {
      chip.textContent = 'API: JSON Server';
      chip.classList.add('is-api');
      chip.setAttribute('data-tooltip', 'Synced via Fetch & XHR with localhost:3001');
    } else {
      chip.textContent = 'Storage: Local';
      chip.classList.remove('is-api');
      chip.setAttribute('data-tooltip', 'Offline/static mode (localStorage). Run npm run api for JSON Server.');
    }
  }

  /**
   * Demonstrates XMLHttpRequest with Promise wrapper & timeout handling
   */
  function probeServerXHR() {
    if (probed) return Promise.resolve(mode === 'json-server');

    return new Promise((resolve) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', `${API_BASE_URL}/projects`, true);
        xhr.timeout = 450;

        xhr.onload = () => {
          probed = true;
          mode = xhr.status >= 200 && xhr.status < 300 ? 'json-server' : 'localStorage';
          updateSyncBadge();
          resolve(mode === 'json-server');
        };

        xhr.onerror = () => {
          probed = true;
          mode = 'localStorage';
          updateSyncBadge();
          resolve(false);
        };

        xhr.ontimeout = () => {
          probed = true;
          mode = 'localStorage';
          updateSyncBadge();
          resolve(false);
        };

        xhr.send();
      } catch (e) {
        probed = true;
        mode = 'localStorage';
        updateSyncBadge();
        resolve(false);
      }
    });
  }

  /**
   * Demonstrates Fetch API + Promise.all + async/await
   */
  async function fetchAllFromServer() {
    const online = await probeServerXHR();
    if (!online) return null;

    const endpoints = ['projects', 'teams', 'tasks', 'activity'];
    const responses = await Promise.all(
      endpoints.map((ep) => fetch(`${API_BASE_URL}/${ep}`))
    );

    if (responses.some((r) => !r.ok)) {
      throw new Error('Failed to fetch one or more JSON Server resources.');
    }

    const [projects, teams, tasks, activity] = await Promise.all(
      responses.map((r) => r.json())
    );
    return { projects, teams, tasks, activity };
  }

  /**
   * Non-blocking Fetch API write-through sync when JSON Server is active
   */
  async function syncMutation(resource, method, id, payload) {
    const online = await probeServerXHR();
    if (!online) return null;

    const url = id != null ? `${API_BASE_URL}/${encodeURIComponent(resource)}/${encodeURIComponent(id)}` : `${API_BASE_URL}/${encodeURIComponent(resource)}`;
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (payload !== undefined && method !== 'DELETE') {
      options.body = JSON.stringify(payload);
    }

    try {
      const res = await fetch(url, options);
      return res.ok ? await res.json() : null;
    } catch (err) {
      console.warn('JSON Server sync skipped:', err.message);
      return null;
    }
  }

  /**
   * Demonstrates jQuery AJAX ($.ajax) when jQuery is loaded on the page
   */
  function loadActivityWithJQuery(callback) {
    if (typeof window.jQuery === 'undefined') {
      callback(null, typeof activityArray !== 'undefined' ? activityArray : []);
      return;
    }

    probeServerXHR().then((online) => {
      if (!online) {
        callback(null, typeof activityArray !== 'undefined' ? activityArray : []);
        return;
      }

      window.jQuery.ajax({
        url: `${API_BASE_URL}/activity`,
        method: 'GET',
        dataType: 'json',
        timeout: 1000,
        success(data) {
          callback(null, Array.isArray(data) ? data : []);
        },
        error() {
          callback(null, typeof activityArray !== 'undefined' ? activityArray : []);
        }
      });
    });
  }

  return {
    getMode: () => mode,
    updateSyncBadge,
    probeServerXHR,
    fetchAllFromServer,
    syncMutation,
    loadActivityWithJQuery
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  ProjectHubAPI.probeServerXHR();
});
