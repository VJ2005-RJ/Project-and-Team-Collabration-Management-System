'use strict';

/**
 * ProjectHub - Dynamic Dashboard (Manager + Team Member views)
 * Uses Array methods (filter, reduce, map) to compute live metrics from data.js.
 */

function initDashboard() {
  const user = getSession();
  if (!user) return;

  const pad = (n) => String(n).padStart(2, '0');

  function renderManagerDashboard() {
    const statsRoot = document.getElementById('managerStats');
    const tbody = document.getElementById('managerProjectsBody');
    if (!statsRoot || !tbody) return;

    const totalProjects = projectsArray.length;
    const completedProjects = projectsArray.filter((p) => p.status === 'completed' || getProjectProgress(p) === 100).length;
    const activeProjects = projectsArray.filter((p) => p.status === 'progress').length;
    const totalMembers = getTotalMemberCount();

    statsRoot.innerHTML = `
      <div class="stat"><span class="stat-label">Total projects</span><strong>${pad(totalProjects)}</strong><span class="stat-note">Projects tracked</span></div>
      <div class="stat"><span class="stat-label">Active projects</span><strong>${pad(activeProjects)}</strong><span class="stat-note">Currently in progress</span></div>
      <div class="stat"><span class="stat-label">Team members</span><strong>${pad(totalMembers)}</strong><span class="stat-note">Across ${teamsArray.length} teams</span></div>
      <div class="stat"><span class="stat-label">Completed</span><strong>${pad(completedProjects)}</strong><span class="stat-note">Projects finished</span></div>
    `;

    if (projectsArray.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4">No projects created yet.</td></tr>';
      return;
    }

    tbody.innerHTML = projectsArray.slice(0, 5).map((p) => {
      const team = findTeam(p.teamId);
      const pct = getProjectProgress(p);
      const model = typeof ProjectModel !== 'undefined' ? ProjectModel.from(p) : null;
      const statusClass = p.status === 'completed' || pct === 100 ? 'completed' : (p.status === 'pending' ? 'pending' : 'progress');
      const statusLabel = model ? model.statusLabel : (statusClass === 'completed' ? 'Completed' : statusClass === 'pending' ? 'Pending' : 'In Progress');

      return `
        <tr>
          <td><a href="project-details.html?id=${encodeURIComponent(p.id)}" class="text-decoration-none">${escapeHtml(p.title)}</a></td>
          <td>${escapeHtml(team ? team.name : 'Unassigned')}</td>
          <td>
            <div class="pct">
              <div class="bar"><div class="bar-fill ${pct === 100 ? 'done' : ''}" style="width:${pct}%"></div></div>
              <b>${pct}%</b>
            </div>
          </td>
          <td><span class="status ${statusClass}">${escapeHtml(statusLabel)}</span></td>
        </tr>`;
    }).join('');
  }

  function renderMemberDashboard() {
    const root = document.getElementById('memberDashboard');
    if (!root) return;

    const mine = tasksArray.filter((t) => t.assignedTo && String(t.assignedTo).toLowerCase() === user.email.toLowerCase());
    const done = mine.filter((t) => t.done).length;
    const pending = mine.length - done;
    const percent = mine.length ? Math.round((done / mine.length) * 100) : 0;

    const rows = mine.map((t) => {
      const team = findTeam(t.teamId);
      return `
        <tr>
          <td>${escapeHtml(t.title)}</td>
          <td>${escapeHtml(team ? team.name : 'Unknown team')}</td>
          <td><span class="status ${t.done ? 'completed' : 'progress'}">${t.done ? 'Completed' : 'In Progress'}</span></td>
        </tr>`;
    }).join('');

    root.innerHTML = `
      <section class="stats" aria-label="My summary">
        <div class="stat"><span class="stat-label">My tasks</span><strong>${pad(mine.length)}</strong><span class="stat-note">Assigned to me</span></div>
        <div class="stat"><span class="stat-label">Completed</span><strong>${pad(done)}</strong><span class="stat-note">Tasks finished</span></div>
        <div class="stat"><span class="stat-label">Pending</span><strong>${pad(pending)}</strong><span class="stat-note">Still to do</span></div>
        <div class="stat"><span class="stat-label">My progress</span><strong>${percent}%</strong>
          <div class="bar" style="margin-top:8px"><div class="bar-fill ${percent === 100 ? 'done' : ''}" style="width:${percent}%"></div></div></div>
      </section>
      <section class="recent">
        <div class="recent-head"><h2>My tasks</h2><a href="tasks.html">Open task tracker</a></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Task</th><th>Team</th><th>Status</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="3">No tasks are assigned to you yet.</td></tr>'}</tbody>
          </table>
        </div>
      </section>`;
  }

  function renderAll() {
    renderManagerDashboard();
    renderMemberDashboard();
  }

  renderAll();
  window.addEventListener('projecthub:data-changed', renderAll);
}

document.addEventListener('DOMContentLoaded', initDashboard);
