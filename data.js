'use strict';

/**
 * ProjectHub - Unified Data Store (projects, teams, tasks, activity)
 * Syncs with localStorage and optionally writes through to JSON Server via ProjectHubAPI.
 */

let _idCounter = 0;
function generateNumericId() {
  _idCounter = (_idCounter + 1) % 1000;
  return Date.now() * 1000 + _idCounter;
}

const DEFAULT_PROJECTS = [
  {
    id: 'college-website',
    title: 'College Website',
    description: 'Development of a modern and responsive college website covering courses, departments, faculty, and events.',
    teamId: 'team-a',
    leader: 'Vaibhav Jain',
    startDate: '2026-09-01',
    deadline: '2026-09-20',
    status: 'progress',
    checklist: [
      { id: 1, text: 'Homepage Design & Semantic Markup', done: true },
      { id: 2, text: 'About College Page & Typography', done: true },
      { id: 3, text: 'Department Showcase Grid', done: true },
      { id: 4, text: 'Contact Form & RegExp Validation', done: true },
      { id: 5, text: 'Final Cross-Browser Testing', done: false }
    ]
  },
  {
    id: 'mobile-application',
    title: 'Mobile Application',
    description: 'A mobile-first web and Android companion application for student announcements and timetable communication.',
    teamId: 'team-b',
    leader: 'Rohan Verma',
    startDate: '2026-09-03',
    deadline: '2026-09-25',
    status: 'progress',
    checklist: [
      { id: 1, text: 'Navigation Shell & Auth Flow', done: true },
      { id: 2, text: 'Push Notification Endpoints', done: true },
      { id: 3, text: 'Student Schedule Feed', done: true },
      { id: 4, text: 'Offline Cache Sync', done: false },
      { id: 5, text: 'QA Regression Suite', done: false }
    ]
  },
  {
    id: 'student-portal',
    title: 'Student Portal',
    description: 'Online portal for managing student profiles, attendance records, and semester course registrations.',
    teamId: 'team-c',
    leader: 'Kabir Patel',
    startDate: '2026-08-20',
    deadline: '2026-09-10',
    status: 'completed',
    checklist: [
      { id: 1, text: 'Database Schema & Seed Data', done: true },
      { id: 2, text: 'Role-Based Login Guard', done: true },
      { id: 3, text: 'Course Enrollment Module', done: true },
      { id: 4, text: 'Production Deployment & Audit', done: true }
    ]
  },
  {
    id: 'library-management',
    title: 'Library Management',
    description: 'Web system for cataloging library books, tracking student issue/return deadlines, and fine alerts.',
    teamId: 'team-d',
    leader: 'Vaibhav Jain',
    startDate: '2026-09-10',
    deadline: '2026-09-30',
    status: 'pending',
    checklist: [
      { id: 1, text: 'ISBN Search & Filter Bar', done: true },
      { id: 2, text: 'Book Issue / Return Workflow', done: true },
      { id: 3, text: 'Overdue Email Reminder Job', done: false },
      { id: 4, text: 'Barcode Scanner Integration', done: false },
      { id: 5, text: 'Admin Inventory Export', done: false }
    ]
  }
];

const DEFAULT_TEAMS = [
  {
    id: 'team-a',
    name: 'Team A',
    description: 'Frontend Web & UI/UX Development',
    members: [
      { id: 1, name: 'Vaibhav Jain', email: 'manager@projecthub.com', role: 'Team Lead' },
      { id: 2, name: 'Ananya Sharma', email: 'ananya@example.com', role: 'Frontend Engineer' }
    ]
  },
  {
    id: 'team-b',
    name: 'Team B',
    description: 'Mobile Application & API Integration',
    members: [
      { id: 3, name: 'Rohan Verma', email: 'rohan@example.com', role: 'Android Dev' },
      { id: 4, name: 'Priya Mehta', email: 'priya@example.com', role: 'QA Analyst' }
    ]
  },
  {
    id: 'team-c',
    name: 'Team C',
    description: 'Student Portal & Database Architecture',
    members: [
      { id: 5, name: 'Kabir Patel', email: 'kabir@example.com', role: 'Full Stack Dev' }
    ]
  },
  {
    id: 'team-d',
    name: 'Team D',
    description: 'Library Systems & Automation',
    members: []
  }
];

const DEFAULT_TASKS = [
  { id: 101, title: 'Homepage Design Layout', teamId: 'team-a', projectId: 'college-website', priority: 'high', done: true, assignedTo: 'ananya@example.com' },
  { id: 102, title: 'About College Page Markup', teamId: 'team-a', projectId: 'college-website', priority: 'medium', done: true, assignedTo: 'ananya@example.com' },
  { id: 103, title: 'Department Showcase Component', teamId: 'team-a', projectId: 'college-website', priority: 'high', done: false, assignedTo: 'ananya@example.com' },
  { id: 104, title: 'Contact Us Form Verification', teamId: 'team-a', projectId: 'college-website', priority: 'low', done: false, assignedTo: '' },
  { id: 105, title: 'Mobile App Navigation Testing', teamId: 'team-b', projectId: 'mobile-application', priority: 'high', done: true, assignedTo: 'priya@example.com' },
  { id: 106, title: 'Push Notification Payload Handler', teamId: 'team-b', projectId: 'mobile-application', priority: 'medium', done: false, assignedTo: 'rohan@example.com' },
  { id: 107, title: 'Semester Registration Schema', teamId: 'team-c', projectId: 'student-portal', priority: 'high', done: true, assignedTo: 'kabir@example.com' },
  { id: 108, title: 'Catalog Search Pagination', teamId: 'team-d', projectId: 'library-management', priority: 'medium', done: false, assignedTo: '' }
];

const DEFAULT_ACTIVITY = [
  { id: 1, action: 'PROJECT_CREATED', actor: 'Vaibhav Jain', detail: 'Initialized College Website & 3 peer projects', timestamp: '2026-09-01T09:00:00Z' }
];

let projectsArray = JSON.parse(JSON.stringify(DEFAULT_PROJECTS));
let teamsArray = JSON.parse(JSON.stringify(DEFAULT_TEAMS));
let tasksArray = JSON.parse(JSON.stringify(DEFAULT_TASKS));
let activityArray = JSON.parse(JSON.stringify(DEFAULT_ACTIVITY));

function loadArrayData() {
  const pairs = [
    ['projecthub_projectsArray', (val) => { projectsArray = val; }],
    ['projecthub_teamsArray', (val) => { teamsArray = val; }],
    ['projecthub_tasksArray', (val) => { tasksArray = val; }],
    ['projecthub_activityArray', (val) => { activityArray = val; }]
  ];

  pairs.forEach(([key, setter]) => {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) setter(parsed);
    } catch (e) {
      console.error(`Error parsing ${key}:`, e);
    }
  });
}

function saveArrayData(reason = 'STATE_UPDATED') {
  localStorage.setItem('projecthub_projectsArray', JSON.stringify(projectsArray));
  localStorage.setItem('projecthub_teamsArray', JSON.stringify(teamsArray));
  localStorage.setItem('projecthub_tasksArray', JSON.stringify(tasksArray));
  localStorage.setItem('projecthub_activityArray', JSON.stringify(activityArray));

  const payload = { reason, projectsArray, teamsArray, tasksArray, activityArray };
  window.dispatchEvent(new CustomEvent('projecthub:data-changed', { detail: payload }));
  if (typeof projectHubDispatcher !== 'undefined') {
    projectHubDispatcher.dispatch({ type: reason, payload });
  }
}

function recordActivity(action, detail) {
  const user = typeof getSession === 'function' ? getSession() : null;
  const actor = user ? user.name : 'System';
  const entry = typeof AuditEntry !== 'undefined'
    ? new AuditEntry(action, actor, detail).toRecord()
    : { id: generateNumericId(), action, actor, detail, timestamp: new Date().toISOString() };
  activityArray.unshift(entry);
  if (activityArray.length > 40) activityArray.length = 40;
  if (typeof ProjectHubAPI !== 'undefined') {
    ProjectHubAPI.syncMutation('activity', 'POST', null, entry);
  }
}

loadArrayData();

/**
 * Background hydration from JSON Server if running
 */
async function hydrateFromApiIfAvailable() {
  if (typeof ProjectHubAPI === 'undefined') return;
  try {
    const remote = await ProjectHubAPI.fetchAllFromServer();
    if (!remote) return;
    if (Array.isArray(remote.projects) && remote.projects.length) projectsArray = remote.projects;
    if (Array.isArray(remote.teams) && remote.teams.length) teamsArray = remote.teams;
    if (Array.isArray(remote.tasks) && remote.tasks.length) tasksArray = remote.tasks;
    if (Array.isArray(remote.activity) && remote.activity.length) activityArray = remote.activity;
    saveArrayData('API_HYDRATED');
  } catch (err) {
    console.warn('API hydration fallback to localStorage:', err.message);
  }
}

/* ------------------------------------------------------------------
 * Lookup Helpers & Computed Metrics
 * ------------------------------------------------------------------ */

function findProject(projectId) {
  return projectsArray.find((p) => p.id === projectId) || null;
}

function findTeam(teamId) {
  return teamsArray.find((t) => t.id === teamId) || null;
}

function findTask(taskId) {
  return tasksArray.find((t) => t.id === taskId) || null;
}

function getProjectProgress(project) {
  if (!project) return 0;
  if (typeof ProjectModel !== 'undefined') {
    return ProjectModel.from(project).progressPercent;
  }
  const list = Array.isArray(project.checklist) ? project.checklist : [];
  if (list.length === 0) return project.status === 'completed' ? 100 : 0;
  const done = list.filter((i) => i.done).length;
  return Math.round((done / list.length) * 100);
}

function getTotalMemberCount() {
  return teamsArray.reduce((sum, team) => sum + (Array.isArray(team.members) ? team.members.length : 0), 0);
}

function memberEmailExists(email) {
  const target = String(email || '').trim().toLowerCase();
  return teamsArray.some((t) => t.members.some((m) => String(m.email).trim().toLowerCase() === target));
}

function revokeLoginIfOrphan(email) {
  if (!memberEmailExists(email)) removeUserAccount(email);
}

function isMemberOfTeam(teamId, email) {
  const team = findTeam(teamId);
  const target = String(email || '').trim().toLowerCase();
  return Boolean(team) && team.members.some((m) => String(m.email).trim().toLowerCase() === target);
}

/* ------------------------------------------------------------------
 * Permission-Checked Mutations (Projects, Teams, Members, Tasks)
 * ------------------------------------------------------------------ */

function addProject({ title, description, teamId, leader, startDate, deadline, status = 'progress' }) {
  requirePermission('manageProjects');
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Project title is required.');
  if (!findTeam(teamId)) throw new Error('Please assign a valid team.');

  const baseSlug = typeof BaseEntity !== 'undefined'
    ? BaseEntity.slugify(cleanTitle)
    : cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const id = findProject(baseSlug) ? `${baseSlug}-${Date.now()}` : (baseSlug || `project-${Date.now()}`);

  const project = {
    id,
    title: cleanTitle,
    description: String(description || '').trim(),
    teamId,
    leader: String(leader || getSession().name).trim(),
    startDate: startDate || new Date().toISOString().slice(0, 10),
    deadline: deadline || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status,
    checklist: [
      { id: 1, text: 'Requirements & Architecture Setup', done: false },
      { id: 2, text: 'Core Feature Implementation', done: false },
      { id: 3, text: 'Testing & Final Review', done: false }
    ]
  };
  projectsArray.push(project);
  recordActivity('PROJECT_CREATED', `Created project "${cleanTitle}"`);
  saveArrayData('PROJECT_CREATED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('projects', 'POST', null, project);
  return project;
}

function deleteProject(projectId) {
  requirePermission('manageProjects');
  const project = findProject(projectId);
  if (!project) throw new Error('Project not found.');
  projectsArray = projectsArray.filter((p) => p.id !== projectId);
  recordActivity('PROJECT_DELETED', `Deleted project "${project.title}"`);
  saveArrayData('PROJECT_DELETED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('projects', 'DELETE', projectId);
}

function toggleProjectChecklistItem(projectId, itemId) {
  requirePermission('manageTasks');
  const project = findProject(projectId);
  if (!project) throw new Error('Project not found.');
  const item = (project.checklist || []).find((c) => c.id === itemId);
  if (!item) throw new Error('Checklist item not found.');
  item.done = !item.done;

  const pct = getProjectProgress(project);
  if (pct === 100) project.status = 'completed';
  else if (pct > 0 && project.status === 'completed') project.status = 'progress';

  recordActivity('CHECKLIST_UPDATED', `${item.done ? 'Completed' : 'Reopened'} "${item.text}" in ${project.title}`);
  saveArrayData('CHECKLIST_UPDATED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('projects', 'PATCH', projectId, { checklist: project.checklist, status: project.status });
  return project;
}

function addTeam({ name, description }) {
  requirePermission('manageTeams');
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Team name is required.');
  const team = { id: 'team-' + generateNumericId(), name: cleanName, description: String(description || '').trim(), members: [] };
  teamsArray.push(team);
  recordActivity('TEAM_CREATED', `Created team "${cleanName}"`);
  saveArrayData('TEAM_CREATED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('teams', 'POST', null, team);
  return team;
}

function deleteTeam(teamId) {
  requirePermission('manageTeams');
  const team = findTeam(teamId);
  if (!team) throw new Error('Team not found.');
  teamsArray = teamsArray.filter((t) => t.id !== teamId);
  tasksArray = tasksArray.filter((t) => t.teamId !== teamId);
  recordActivity('TEAM_DELETED', `Deleted team "${team.name}"`);
  saveArrayData('TEAM_DELETED');
  team.members.forEach((m) => revokeLoginIfOrphan(m.email));
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('teams', 'DELETE', teamId);
}

function addMember(teamId, { name, email, role }) {
  requirePermission('manageMembers');
  const team = findTeam(teamId);
  if (!team) throw new Error('Team not found.');
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const emailPattern = typeof EMAIL_REGEX !== 'undefined' ? EMAIL_REGEX : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!cleanName || !cleanEmail) throw new Error('Member name and email are required.');
  if (!emailPattern.test(cleanEmail)) throw new Error('Please enter a valid email address.');
  if (memberEmailExists(cleanEmail)) throw new Error('A member with this email already exists.');
  const member = { id: generateNumericId(), name: cleanName, email: cleanEmail, role: String(role || '').trim() };
  team.members.push(member);
  recordActivity('MEMBER_ADDED', `Added ${cleanName} to ${team.name}`);
  saveArrayData('MEMBER_ADDED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('teams', 'PATCH', teamId, { members: team.members });
  return member;
}

function removeMember(teamId, memberId) {
  requirePermission('manageMembers');
  const team = findTeam(teamId);
  const member = team && team.members.find((m) => m.id === memberId);
  if (!member) throw new Error('Member not found.');
  team.members = team.members.filter((m) => m.id !== memberId);
  const email = String(member.email).trim().toLowerCase();
  tasksArray.forEach((t) => {
    if (String(t.assignedTo || '').toLowerCase() === email) t.assignedTo = '';
  });
  recordActivity('MEMBER_REMOVED', `Removed ${member.name} from ${team.name}`);
  saveArrayData('MEMBER_REMOVED');
  revokeLoginIfOrphan(member.email);
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('teams', 'PATCH', teamId, { members: team.members });
}

function addTask({ title, teamId, assignedTo, projectId = '', priority = 'medium' }) {
  requirePermission('manageTasks');
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Task title is required.');
  if (!findTeam(teamId)) throw new Error('Team not found.');
  const assignee = String(assignedTo || '').trim().toLowerCase();
  if (assignee && !isMemberOfTeam(teamId, assignee)) throw new Error('Assignee must be a member of the selected team.');
  const task = {
    id: generateNumericId(),
    title: cleanTitle,
    teamId,
    projectId,
    priority: ['high', 'medium', 'low'].includes(priority) ? priority : 'medium',
    done: false,
    assignedTo: assignee
  };
  tasksArray.push(task);
  recordActivity('TASK_CREATED', `Added task "${cleanTitle}"`);
  saveArrayData('TASK_CREATED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('tasks', 'POST', null, task);
  return task;
}

function updateTask(taskId, changes = {}) {
  requirePermission('manageTasks');
  const task = findTask(taskId);
  if (!task) throw new Error('Task not found.');
  if ('title' in changes) {
    const cleanTitle = String(changes.title || '').trim();
    if (!cleanTitle) throw new Error('Task title is required.');
    task.title = cleanTitle;
  }
  if ('assignedTo' in changes) {
    const assignee = String(changes.assignedTo || '').trim().toLowerCase();
    if (assignee && !isMemberOfTeam(task.teamId, assignee)) throw new Error('Assignee must be a member of the task\'s team.');
    task.assignedTo = assignee;
  }
  if ('priority' in changes && ['high', 'medium', 'low'].includes(changes.priority)) {
    task.priority = changes.priority;
  }
  recordActivity('TASK_UPDATED', `Updated task "${task.title}"`);
  saveArrayData('TASK_UPDATED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('tasks', 'PATCH', taskId, task);
  return task;
}

function deleteTask(taskId) {
  requirePermission('manageTasks');
  const task = findTask(taskId);
  if (!task) throw new Error('Task not found.');
  tasksArray = tasksArray.filter((t) => t.id !== taskId);
  recordActivity('TASK_DELETED', `Deleted task "${task.title}"`);
  saveArrayData('TASK_DELETED');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('tasks', 'DELETE', taskId);
}

// Managers can update any task; Team Members only tasks assigned to them.
function setTaskDone(taskId, done) {
  const user = getSession();
  if (!user) throw new PermissionError('Please log in first.');
  const task = findTask(taskId);
  if (!task) throw new Error('Task not found.');
  const isOwn = Boolean(task.assignedTo) && String(task.assignedTo).toLowerCase() === user.email.toLowerCase();
  if (!(can('updateAnyTask') || (can('updateOwnTask') && isOwn))) {
    throw new PermissionError('You can only update tasks assigned to you.');
  }
  task.done = Boolean(done);
  recordActivity('TASK_STATUS', `${task.done ? 'Completed' : 'Reopened'} "${task.title}"`);
  saveArrayData('TASK_STATUS');
  if (typeof ProjectHubAPI !== 'undefined') ProjectHubAPI.syncMutation('tasks', 'PATCH', taskId, { done: task.done });
  return task;
}
