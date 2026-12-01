'use strict';

/**
 * ProjectHub - Dynamic Project Details & Persistent Checklist (needs data.js, auth.js)
 * Reads URL ?id= (URI-decoded) and saves checklist toggles to localStorage / JSON Server.
 */

function initProjectDetails() {
  const checkList = document.getElementById('projectChecklist');
  const switcher = document.getElementById('projectSwitcher');
  if (!checkList) return;

  const params = new URLSearchParams(window.location.search);
  let activeProjectId = params.get('id') || (projectsArray[0] && projectsArray[0].id) || '';

  function populateSwitcher() {
    if (!switcher) return;
    switcher.innerHTML = projectsArray
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`)
      .join('');
    if (findProject(activeProjectId)) {
      switcher.value = activeProjectId;
    } else if (projectsArray[0]) {
      activeProjectId = projectsArray[0].id;
      switcher.value = activeProjectId;
    }
  }

  function renderProject() {
    const project = findProject(activeProjectId) || projectsArray[0];
    if (!project) return;
    activeProjectId = project.id;

    const team = findTeam(project.teamId);
    const items = Array.isArray(project.checklist) ? project.checklist : [];
    const total = items.length;
    const completed = items.filter((i) => i.done).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : getProjectProgress(project);

    document.getElementById('detailSubtitle').textContent = project.title;
    document.getElementById('detailTitle').textContent = project.title;
    document.getElementById('detailDesc').textContent = project.description;
    document.getElementById('detailLeader').textContent = project.leader || 'Vaibhav Jain';
    document.getElementById('detailTeam').textContent = team ? team.name : 'Unassigned';
    document.getElementById('detailStart').textContent = project.startDate || 'TBD';
    document.getElementById('detailDeadline').textContent = project.deadline || 'TBD';

    const bigStat = document.getElementById('detailPercent');
    const barFill = document.getElementById('detailBarFill');
    const note = document.getElementById('detailNote');

    if (bigStat) bigStat.textContent = `${percent}%`;
    if (barFill) {
      barFill.style.width = `${percent}%`;
      barFill.classList.toggle('done', percent === 100);
    }
    if (note) {
      note.textContent = `${completed} of ${total} tasks are marked complete.`;
    }

    const canEdit = can('manageTasks');
    checkList.innerHTML = items.length === 0
      ? '<li class="text-muted">No checklist items defined for this project.</li>'
      : items.map((item) => `
          <li class="${item.done ? 'done' : ''}"
              data-item-id="${item.id}"
              style="cursor: ${canEdit ? 'pointer' : 'default'}"
              ${canEdit ? 'title="Click to toggle completion"' : ''}>
            ${escapeHtml(item.text)}
          </li>
        `).join('');
  }

  checkList.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-item-id]');
    if (!li || !can('manageTasks')) return;
    try {
      toggleProjectChecklistItem(activeProjectId, Number(li.dataset.itemId));
      renderProject();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  if (switcher) {
    switcher.addEventListener('change', () => {
      activeProjectId = switcher.value;
      const nextUrl = `${window.location.pathname}?id=${encodeURIComponent(activeProjectId)}`;
      window.history.replaceState({}, '', nextUrl);
      renderProject();
    });
  }

  populateSwitcher();
  renderProject();

  window.addEventListener('projecthub:data-changed', () => {
    populateSwitcher();
    renderProject();
  });
}

document.addEventListener('DOMContentLoaded', initProjectDetails);
