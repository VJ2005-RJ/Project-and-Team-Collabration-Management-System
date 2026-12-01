/**
 * ProjectHub - In-memory arrays (teams, tasks) + localStorage sync
 */

// Global teams array
let teamsArray = [
  {
    id: 'team-a',
    name: 'Team A',
    description: 'Frontend Web & UI/UX Development',
    members: [
      { id: 1, name: 'Vaibhav Jain', email: 'vaibhav@example.com', role: 'Team Lead' },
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
  }
];

// Global tasks array
let tasksArray = [
  { id: 101, title: 'Homepage Design Layout', teamId: 'team-a', done: true, assignedTo: 'ananya@example.com' },
  { id: 102, title: 'About College Page Markup', teamId: 'team-a', done: true, assignedTo: 'ananya@example.com' },
  { id: 103, title: 'Department Showcase Component', teamId: 'team-a', done: false, assignedTo: 'ananya@example.com' },
  { id: 104, title: 'Contact Us Form Verification', teamId: 'team-a', done: false, assignedTo: '' },
  { id: 105, title: 'Mobile App Navigation Testing', teamId: 'team-b', done: true, assignedTo: 'priya@example.com' }
];

// Optional: sync array state in localStorage so changes persist across page clicks
function loadArrayData() {
  const storedTeams = localStorage.getItem('projecthub_teamsArray');
  if (storedTeams) {
    try {
      teamsArray = JSON.parse(storedTeams);
    } catch (e) {
      console.error('Error parsing stored teams array:', e);
    }
  }

  const storedTasks = localStorage.getItem('projecthub_tasksArray');
  if (storedTasks) {
    try {
      tasksArray = JSON.parse(storedTasks);
    } catch (e) {
      console.error('Error parsing stored tasks array:', e);
    }
  }
}

function saveArrayData() {
  localStorage.setItem('projecthub_teamsArray', JSON.stringify(teamsArray));
  localStorage.setItem('projecthub_tasksArray', JSON.stringify(tasksArray));
}

loadArrayData();

/* ------------------------------------------------------------------
 * Permission-checked data operations.
 * Every function that changes teams, members or tasks lives here and
 * calls requirePermission() (see auth.js) before doing anything, so
 * calling them from the console as the wrong role throws PermissionError.
 * ------------------------------------------------------------------ */

function findTeam(teamId) {
  return teamsArray.find((t) => t.id === teamId) || null;
}

function findTask(taskId) {
  return tasksArray.find((t) => t.id === taskId) || null;
}

function memberEmailExists(email) {
  const target = String(email || '').trim().toLowerCase();
  return teamsArray.some((t) => t.members.some((m) => String(m.email).trim().toLowerCase() === target));
}

// Revoke a member's login once they no longer belong to any team.
function revokeLoginIfOrphan(email) {
  if (!memberEmailExists(email)) removeUserAccount(email);
}

function addTeam({ name, description }) {
  requirePermission('manageTeams');
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Team name is required.');
  const team = { id: 'team-' + Date.now(), name: cleanName, description: String(description || '').trim(), members: [] };
  teamsArray.push(team);
  saveArrayData();
  return team;
}

function deleteTeam(teamId) {
  requirePermission('manageTeams');
  const team = findTeam(teamId);
  if (!team) throw new Error('Team not found.');
  teamsArray = teamsArray.filter((t) => t.id !== teamId);
  tasksArray = tasksArray.filter((t) => t.teamId !== teamId);
  saveArrayData();
  team.members.forEach((m) => revokeLoginIfOrphan(m.email));
}

function addMember(teamId, { name, email, role }) {
  requirePermission('manageMembers');
  const team = findTeam(teamId);
  if (!team) throw new Error('Team not found.');
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();
  if (!cleanName || !cleanEmail) throw new Error('Member name and email are required.');
  if (memberEmailExists(cleanEmail)) throw new Error('A member with this email already exists.');
  const member = { id: Date.now(), name: cleanName, email: cleanEmail, role: String(role || '').trim() };
  team.members.push(member);
  saveArrayData();
  return member;
}

function removeMember(teamId, memberId) {
  requirePermission('manageMembers');
  const team = findTeam(teamId);
  const member = team && team.members.find((m) => m.id === memberId);
  if (!member) throw new Error('Member not found.');
  team.members = team.members.filter((m) => m.id !== memberId);
  const email = String(member.email).trim().toLowerCase();
  // Tasks assigned to the removed member become unassigned.
  tasksArray.forEach((t) => {
    if (String(t.assignedTo || '').toLowerCase() === email) t.assignedTo = '';
  });
  saveArrayData();
  revokeLoginIfOrphan(member.email);
}

function isMemberOfTeam(teamId, email) {
  const team = findTeam(teamId);
  const target = String(email || '').trim().toLowerCase();
  return !!team && team.members.some((m) => String(m.email).trim().toLowerCase() === target);
}

function addTask({ title, teamId, assignedTo }) {
  requirePermission('manageTasks');
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Task title is required.');
  if (!findTeam(teamId)) throw new Error('Team not found.');
  const assignee = String(assignedTo || '').trim().toLowerCase();
  if (assignee && !isMemberOfTeam(teamId, assignee)) throw new Error('Assignee must be a member of the selected team.');
  const task = { id: Date.now(), title: cleanTitle, teamId, done: false, assignedTo: assignee };
  tasksArray.push(task);
  saveArrayData();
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
  saveArrayData();
  return task;
}

function deleteTask(taskId) {
  requirePermission('manageTasks');
  if (!findTask(taskId)) throw new Error('Task not found.');
  tasksArray = tasksArray.filter((t) => t.id !== taskId);
  saveArrayData();
}

// Managers can update any task; Team Members only tasks assigned to them.
function setTaskDone(taskId, done) {
  const user = getSession();
  if (!user) throw new PermissionError('Please log in first.');
  const task = findTask(taskId);
  if (!task) throw new Error('Task not found.');
  const isOwn = !!task.assignedTo && String(task.assignedTo).toLowerCase() === user.email.toLowerCase();
  if (!(can('updateAnyTask') || (can('updateOwnTask') && isOwn))) {
    throw new PermissionError('You can only update tasks assigned to you.');
  }
  task.done = !!done;
  saveArrayData();
  return task;
}
