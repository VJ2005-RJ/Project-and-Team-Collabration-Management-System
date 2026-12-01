'use strict';

/**
 * ProjectHub - Dynamic Projects List with Search, Status Filter, Sorting,
 * Bootstrap Pagination, jQuery Toggle Form, and RBAC Project Create/Delete.
 */

function initProjectsPage() {
  const projectList = document.getElementById('projectsList');
  const searchInput = document.getElementById('projectSearchInput');
  const statusFilter = document.getElementById('projectStatusFilter');
  const sortSelect = document.getElementById('projectSortSelect');
  const paginationRoot = document.getElementById('projectsPagination');
  const projectTeamSelect = document.getElementById('projectTeamSelect');
  const projectForm = document.getElementById('projectForm');

  if (!projectList) return;

  const canManageProjects = can('manageProjects');
  const PAGE_SIZE = 3;
  let currentPage = 1;

  function populateTeams() {
    if (!projectTeamSelect) return;
    projectTeamSelect.innerHTML = teamsArray
      .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
      .join('');
  }

  function getFilteredProjects() {
    const query = (searchInput ? searchInput.value : '').toLowerCase().trim();
    const status = statusFilter ? statusFilter.value : 'all';
    const sortBy = sortSelect ? sortSelect.value : 'deadline';

    const filtered = projectsArray.filter((p) => {
      const team = findTeam(p.teamId);
      const haystack = `${p.title} ${p.description} ${team ? team.name : ''}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesStatus = status === 'all' || p.status === status;
      return matchesQuery && matchesStatus;
    });

    return filtered.slice().sort((a, b) => {
      switch (sortBy) {
        case 'progress':
          return getProjectProgress(b) - getProjectProgress(a);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return String(a.deadline || '').localeCompare(String(b.deadline || ''));
      }
    });
  }

  function renderPagination(totalItems) {
    if (!paginationRoot) return;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    if (totalPages <= 1) {
      paginationRoot.innerHTML = '';
      return;
    }

    let html = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
      <button class="page-link" type="button" data-page="${currentPage - 1}" aria-label="Previous">&laquo; Prev</button>
    </li>`;

    for (let i = 1; i <= totalPages; i++) {
      html += `<li class="page-item ${i === currentPage ? 'active' : ''}">
        <button class="page-link" type="button" data-page="${i}">${i}</button>
      </li>`;
    }

    html += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
      <button class="page-link" type="button" data-page="${currentPage + 1}" aria-label="Next">Next &raquo;</button>
    </li>`;

    paginationRoot.innerHTML = html;
  }

  function renderProjects() {
    const items = getFilteredProjects();
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = items.slice(start, start + PAGE_SIZE);

    if (pageItems.length === 0) {
      projectList.innerHTML = '<div class="alert alert-light border text-center py-4">No projects match your current search or filter.</div>';
      renderPagination(0);
      return;
    }

    projectList.innerHTML = pageItems.map((p) => {
      const team = findTeam(p.teamId);
      const pct = getProjectProgress(p);
      const statusClass = p.status === 'completed' || pct === 100 ? 'completed' : (p.status === 'pending' ? 'pending' : 'progress');
      const cardTone = statusClass === 'completed' ? 'is-done' : (statusClass === 'pending' ? 'is-pending' : '');
      const statusLabel = statusClass === 'completed' ? 'Completed' : (statusClass === 'pending' ? 'Pending' : 'In Progress');
      const detailsHref = `project-details.html?id=${encodeURIComponent(p.id)}`;

      return `
        <article class="project ${cardTone}">
          <div>
            <h2><a href="${detailsHref}">${escapeHtml(p.title)}</a></h2>
            <p class="project-desc">${escapeHtml(p.description)}</p>
          </div>
          <dl class="meta">
            <div><dt>Team</dt><dd>${escapeHtml(team ? team.name : 'Unassigned')}</dd></div>
            <div><dt>Deadline</dt><dd><time datetime="${escapeHtml(p.deadline)}">${escapeHtml(p.deadline)}</time></dd></div>
          </dl>
          <div>
            <div class="meter-label"><span>Progress</span><b>${pct}%</b></div>
            <div class="bar"><div class="bar-fill ${pct === 100 ? 'done' : ''}" style="width:${pct}%"></div></div>
          </div>
          <div class="project-actions">
            <span class="status ${statusClass}">${statusLabel}</span>
            <div class="project-btn-row">
              <a href="${detailsHref}" class="btn-ghost-sm text-decoration-none">Details &rarr;</a>
              ${canManageProjects ? `<button type="button" class="btn-danger-sm" data-delete-project="${escapeHtml(p.id)}">Delete</button>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');

    renderPagination(items.length);
  }

  if (paginationRoot) {
    paginationRoot.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-page]');
      if (!btn || btn.closest('.disabled')) return;
      currentPage = Number(btn.dataset.page);
      renderProjects();
    });
  }

  projectList.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('button[data-delete-project]');
    if (!delBtn) return;
    const ok = await openConfirmModal({
      title: 'Delete Project',
      message: 'Remove this project from ProjectHub?',
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) return;
    try {
      deleteProject(delBtn.dataset.deleteProject);
      showFeedback('Project deleted.', 'success');
      renderProjects();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  if (projectForm) {
    projectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        addProject({
          title: document.getElementById('projectTitle').value,
          description: document.getElementById('projectDesc').value,
          teamId: projectTeamSelect.value,
          deadline: document.getElementById('projectDeadline').value,
          status: document.getElementById('projectStatus').value
        });
        projectForm.reset();
        showFeedback('New project added!', 'success');
        currentPage = 1;
        renderProjects();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  }

  [searchInput, statusFilter, sortSelect].forEach((ctrl) => {
    if (!ctrl) return;
    ctrl.addEventListener(ctrl.tagName === 'INPUT' ? 'input' : 'change', () => {
      currentPage = 1;
      renderProjects();
    });
  });

  populateTeams();
  renderProjects();

  window.addEventListener('projecthub:data-changed', () => {
    populateTeams();
    renderProjects();
  });
}

document.addEventListener('DOMContentLoaded', initProjectsPage);
