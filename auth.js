'use strict';

/**
 * ProjectHub - Authentication, session & role-based access control (RBAC)
 *
 * FRONTEND-ONLY DEMO: passwords are hashed (PBKDF2-SHA256 + per-user salt) and
 * never stored in plaintext, but everything lives in the browser's localStorage,
 * so this is NOT real security. See README.md ("Limitations").
 */

const AUTH_KEYS = {
  users: 'projecthub_users',
  session: 'projecthub_user',
  attempts: 'projecthub_login_attempts'
};
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const PBKDF2_ITERATIONS = 100000;
const MIN_PASSWORD_LENGTH = 8;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;

const ROLES = { MANAGER: 'manager', MEMBER: 'member' };
const ROLE_LABELS = { manager: 'Manager', member: 'Team Member' };

// What each role is allowed to do. Checked inside the functions that change data.
const PERMISSIONS = {
  manager: ['viewProjects', 'viewTeams', 'viewTasks', 'viewReports', 'manageProjects', 'manageTeams', 'manageMembers', 'manageTasks', 'updateAnyTask'],
  member: ['viewProjects', 'viewTeams', 'viewTasks', 'updateOwnTask']
};

// Pages limited to certain roles (page file name -> allowed roles). Empty = any logged-in user.
const PAGE_ACCESS = {};

// Demo accounts (hashes only - passwords are listed in README.md).
const SEED_USERS = [
  {
    email: 'manager@projecthub.com',
    name: 'Vaibhav Jain',
    role: 'manager',
    salt: 'cwi9/DkziKg56k4pOMMVZw==',
    hash: 'LtDStXApho5o7/bsq7ngQMCL0gzNOKiP4xb26Mu/ExM=',
    iterations: 100000
  },
  {
    email: 'ananya@example.com',
    name: 'Ananya Sharma',
    role: 'member',
    salt: 'lQC91mKLzOEH7nxj2mjpkg==',
    hash: 'kUXaOqphu3AOgTTlcrEcUgRmsfKw+/o86v+RGfWZuXk=',
    iterations: 100000
  },
  {
    email: 'rohan@example.com',
    name: 'Rohan Verma',
    role: 'member',
    salt: 'mcPAX3CnLdHrulMa24IyLQ==',
    hash: 'lsOzPRucN1s7ua22TV2d5LgSUarXD6EMcyScWV9jekw=',
    iterations: 100000
  },
  {
    email: 'priya@example.com',
    name: 'Priya Mehta',
    role: 'member',
    salt: 'PEbxBdA11xe/MTaCzdAZzw==',
    hash: '72k1J+ocQdUNdkChf+Cjhoxo9K1BrEpALzUSp9LT8Wc=',
    iterations: 100000
  },
  {
    email: 'kabir@example.com',
    name: 'Kabir Patel',
    role: 'member',
    salt: 'd1rmMx19dGX1vmBOj4+6fQ==',
    hash: '3dU/wbpQ6BTJmrAl8iIEIZwwitYtLj5pb4vahtbS7RI=',
    iterations: 100000
  }
];

class PermissionError extends Error {
  constructor(message) {
    super(message || 'You do not have permission to do that.');
    this.name = 'PermissionError';
  }
}

/* ---------- small helpers ---------- */

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function bytesToBase64(bytes) {
  let bin = '';
  new Uint8Array(bytes).forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function base64ToBytes(b64) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

/* ---------- password hashing ---------- */

async function derivePasswordHash(password, saltB64, iterations = PBKDF2_ITERATIONS) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('Secure hashing is unavailable. Open the project via http://localhost or https.');
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: base64ToBytes(saltB64), iterations },
    keyMaterial, 256
  );
  return bytesToBase64(bits);
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return '';
}

/* ---------- user store ---------- */

function getUsers() {
  const users = readJSON(AUTH_KEYS.users, null);
  if (!Array.isArray(users) || users.length === 0) {
    localStorage.setItem(AUTH_KEYS.users, JSON.stringify(SEED_USERS));
    return SEED_USERS.slice();
  }
  return users.filter((u) => u && typeof u.email === 'string' && u.hash && u.salt && ROLE_LABELS[u.role]);
}

function saveUsers(users) {
  localStorage.setItem(AUTH_KEYS.users, JSON.stringify(users));
}

function findUser(email) {
  const target = normalizeEmail(email);
  return getUsers().find((u) => normalizeEmail(u.email) === target) || null;
}

/** Create a login account (manager only). Stores a salted hash, never the password. */
async function registerUser({ name, email, password, role = ROLES.MEMBER }) {
  requirePermission('manageMembers');
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(name || '').trim();
  const emailPattern = typeof EMAIL_REGEX !== 'undefined' ? EMAIL_REGEX : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!cleanName || !cleanEmail) throw new Error('Name and email are required.');
  if (!emailPattern.test(cleanEmail)) throw new Error('Please enter a valid email address.');
  if (role !== ROLES.MEMBER) throw new PermissionError('Only Team Member accounts can be created here.');
  const pwError = validatePassword(password);
  if (pwError) throw new Error(pwError);
  if (findUser(cleanEmail)) throw new Error('An account with this email already exists.');

  const salt = bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await derivePasswordHash(password, salt);
  const users = getUsers();
  users.push({ email: cleanEmail, name: cleanName, role, salt, hash, iterations: PBKDF2_ITERATIONS });
  saveUsers(users);
}

/** Remove a Team Member login (manager only). Manager accounts can't be removed this way. */
function removeUserAccount(email) {
  requirePermission('manageMembers');
  const target = normalizeEmail(email);
  saveUsers(getUsers().filter((u) => !(normalizeEmail(u.email) === target && u.role === ROLES.MEMBER)));
}

/* ---------- login / session ---------- */

function getLockState() {
  const state = readJSON(AUTH_KEYS.attempts, { count: 0, lockUntil: 0 });
  return { count: Number(state.count) || 0, lockUntil: Number(state.lockUntil) || 0 };
}

function recordFailedAttempt() {
  const state = getLockState();
  state.count += 1;
  if (state.count >= MAX_FAILED_ATTEMPTS) {
    state.lockUntil = Date.now() + LOCKOUT_MS;
    state.count = 0;
  }
  localStorage.setItem(AUTH_KEYS.attempts, JSON.stringify(state));
}

async function login(email, password, role) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !password) return { ok: false, error: 'Please enter both your email and password.' };
  if (!ROLE_LABELS[role]) return { ok: false, error: 'Please select a role.' };

  const lock = getLockState();
  if (lock.lockUntil > Date.now()) {
    const secs = Math.ceil((lock.lockUntil - Date.now()) / 1000);
    return { ok: false, error: `Too many failed attempts. Try again in ${secs}s.` };
  }

  let user;
  let hash;
  try {
    user = findUser(cleanEmail);
    // Hash even when the user doesn't exist so timing doesn't reveal which emails are registered.
    hash = await derivePasswordHash(password, user ? user.salt : SEED_USERS[0].salt, user ? user.iterations : PBKDF2_ITERATIONS);
  } catch (e) {
    return { ok: false, error: e.message };
  }

  if (!user || !safeEqual(hash, user.hash)) {
    recordFailedAttempt();
    return { ok: false, error: 'Incorrect email or password.' };
  }
  if (user.role !== role) {
    recordFailedAttempt();
    return { ok: false, error: `This account is not a ${ROLE_LABELS[role]} account. Please choose the correct role.` };
  }

  localStorage.removeItem(AUTH_KEYS.attempts);
  const now = Date.now();
  localStorage.setItem(AUTH_KEYS.session, JSON.stringify({
    email: user.email, name: user.name, role: user.role, loginAt: now, expiresAt: now + SESSION_TTL_MS
  }));
  return { ok: true, user };
}

function logout() {
  localStorage.removeItem(AUTH_KEYS.session);
}

/** Returns the validated session or null. Bad, expired or tampered sessions are cleared. */
function getSession() {
  const s = readJSON(AUTH_KEYS.session, null);
  const valid = s && typeof s === 'object' && typeof s.email === 'string' && typeof s.name === 'string' &&
    ROLE_LABELS[s.role] && Number(s.expiresAt) > Date.now();
  if (!valid) {
    if (localStorage.getItem(AUTH_KEYS.session) !== null) logout();
    return null;
  }
  // Session must still match a real account with the same role.
  const account = findUser(s.email);
  if (!account || account.role !== s.role) {
    logout();
    return null;
  }
  return s;
}

function currentUser() {
  return getSession();
}

/* ---------- permissions ---------- */

function can(action) {
  const user = getSession();
  return Boolean(user) && (PERMISSIONS[user.role] || []).includes(action);
}

function requirePermission(action) {
  if (!getSession()) throw new PermissionError('Please log in first.');
  if (!can(action)) throw new PermissionError('Your role (' + ROLE_LABELS[getSession().role] + ') is not allowed to do this.');
  return true;
}

/* ---------- page protection & UI ---------- */

function currentPage() {
  return window.location.pathname.split('/').pop() || 'index.html';
}

function redirectTo(page) {
  document.documentElement.style.display = 'none';
  window.location.replace(page);
}

/** Returns true if the page may render. */
function enforcePageAccess() {
  const page = currentPage();
  const session = getSession();

  if (page === 'index.html') {
    if (session) { redirectTo('dashboard.html'); return false; }
    return true;
  }
  if (!session) { redirectTo('index.html'); return false; }
  const allowed = PAGE_ACCESS[page];
  if (allowed && !allowed.includes(session.role)) { redirectTo('dashboard.html'); return false; }
  return true;
}

function applyRoleUI(session) {
  document.body.dataset.role = session.role;
  const hideAttr = session.role === ROLES.MANAGER ? '[data-member-only]' : '[data-manager-only]';
  document.querySelectorAll(hideAttr).forEach((el) => el.remove());
}

function renderUserBadge(session) {
  const initial = session.name.charAt(0).toUpperCase();
  const roleLabel = ROLE_LABELS[session.role];
  const whoBadge = document.querySelector('.who');

  if (whoBadge) {
    whoBadge.textContent = '';
    const avatar = document.createElement('span');
    avatar.textContent = initial;
    const role = document.createElement('em');
    role.className = 'who-role';
    role.textContent = roleLabel;
    whoBadge.append(avatar, document.createTextNode(session.name), role);
  }

  const logoutLink = document.querySelector('.topbar a.logout');
  if (logoutLink && !document.querySelector('.topbar-meta')) {
    const meta = document.createElement('div');
    meta.className = 'topbar-meta';

    const syncChip = document.createElement('span');
    syncChip.id = 'syncModeChip';
    syncChip.className = 'sync-chip';
    syncChip.textContent = 'Storage: Local';

    const chip = document.createElement('span');
    chip.className = 'user-chip';
    chip.textContent = `${session.name} \u00b7 ${roleLabel}`;

    meta.append(syncChip, chip);
    logoutLink.parentNode.insertBefore(meta, logoutLink);

    if (typeof ProjectHubAPI !== 'undefined') {
      ProjectHubAPI.updateSyncBadge();
    }
  }
}

function initLoginForm() {
  const form = document.querySelector('form.login');
  if (!form) return;
  const errorBox = document.getElementById('loginError');
  const button = form.querySelector('button[type="submit"]');

  const showError = (msg) => {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    button.disabled = true;
    const result = await login(email, password, role);
    button.disabled = false;

    if (!result.ok) {
      showError(result.error);
      return;
    }
    window.location.href = 'dashboard.html';
  });
}

function initAuth() {
  if (!enforcePageAccess()) return;

  initLoginForm();

  const session = getSession();
  if (session) {
    applyRoleUI(session);
    renderUserBadge(session);
  }

  document.querySelectorAll('a.logout').forEach((link) => {
    link.addEventListener('click', logout);
  });
}

document.addEventListener('DOMContentLoaded', initAuth);
