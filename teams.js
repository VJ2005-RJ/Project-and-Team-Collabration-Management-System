'use strict';

/**
 * ProjectHub - Team & member management (needs data.js, auth.js, nav.js)
 */

function initTeamManagement() {
  const teamsContainer = document.getElementById('teamsContainer');
  const teamSelect = document.getElementById('teamSelect');
  const teamForm = document.getElementById('teamForm');
  const memberForm = document.getElementById('memberForm');

  if (!teamsContainer) return;

  const canManageTeams = can('manageTeams');
  const canManageMembers = can('manageMembers');

  function populateTeamDropdown() {
    if (!teamSelect) return;
    const prev = teamSelect.value;
    teamSelect.innerHTML = '';
    if (teamsArray.length === 0) {
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = 'Create a team first';
      teamSelect.appendChild(emptyOpt);
      return;
    }
    teamsArray.forEach((team) => {
      const opt = document.createElement('option');
      opt.value = team.id;
      opt.textContent = team.name;
      teamSelect.appendChild(opt);
    });
    if (prev && findTeam(prev)) teamSelect.value = prev;
  }

  function renderTeamsList() {
    teamsContainer.innerHTML = '';

    if (teamsArray.length === 0) {
      teamsContainer.innerHTML = '<p class="empty-notice">No teams exist yet.</p>';
      return;
    }

    teamsArray.forEach((team) => {
      const card = document.createElement('article');
      card.className = 'team-card';

      const header = document.createElement('div');
      header.className = 'team-card-header';
      header.innerHTML = `
        <h4>${escapeHtml(team.name)}</h4>
        <span class="header-actions">
          <span class="badge">${team.members.length} Members</span>
          ${canManageTeams ? `<button type="button" class="btn-danger-sm" data-action="delete-team" data-team-id="${escapeHtml(team.id)}">Delete team</button>` : ''}
        </span>
      `;
      card.appendChild(header);

      const desc = document.createElement('p');
      desc.className = 'team-desc-text';
      desc.textContent = team.description;
      card.appendChild(desc);

      const memberList = document.createElement('ul');
      memberList.className = 'member-list';

      if (team.members.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'empty-notice';
        empty.textContent = 'No members registered yet.';
        memberList.appendChild(empty);
      } else {
        team.members.forEach((member) => {
          const item = document.createElement('li');
          item.className = 'member-item';
          const initial = member.name ? member.name.charAt(0).toUpperCase() : '?';

          item.innerHTML = `
            <div class="member-avatar">${escapeHtml(initial)}</div>
            <div class="member-info">
              <div class="member-name">${escapeHtml(member.name)}</div>
              <div class="member-meta">${escapeHtml(member.role)} &bull; ${escapeHtml(member.email)}</div>
            </div>
            ${canManageMembers ? `<button type="button" class="btn-danger-sm" data-action="remove-member" data-team-id="${escapeHtml(team.id)}" data-member-id="${escapeHtml(member.id)}">Remove</button>` : ''}
          `;
          memberList.appendChild(item);
        });
      }

      card.appendChild(memberList);
      teamsContainer.appendChild(card);
    });
  }

  teamsContainer.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    try {
      if (btn.dataset.action === 'delete-team') {
        const ok = await openConfirmModal({
          title: 'Delete Team',
          message: 'Delete this team and all of its tasks? Members will lose their login if not in another team.',
          confirmText: 'Delete Team',
          danger: true
        });
        if (!ok) return;
        deleteTeam(btn.dataset.teamId);
        showFeedback('Team deleted.', 'success');
      } else if (btn.dataset.action === 'remove-member') {
        const ok = await openConfirmModal({
          title: 'Remove Member',
          message: 'Remove this member? They will lose their login and be unassigned from their tasks.',
          confirmText: 'Remove Member',
          danger: true
        });
        if (!ok) return;
        removeMember(btn.dataset.teamId, Number(btn.dataset.memberId));
        showFeedback('Member removed.', 'success');
      }
      populateTeamDropdown();
      renderTeamsList();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  if (teamForm) {
    teamForm.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        addTeam({
          name: document.getElementById('teamName').value,
          description: document.getElementById('teamDesc').value
        });
        teamForm.reset();
        showFeedback('New team added!', 'success');
        populateTeamDropdown();
        renderTeamsList();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  }

  if (memberForm) {
    memberForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('memberName').value.trim();
      const email = document.getElementById('memberEmail').value.trim();
      const role = document.getElementById('memberRole').value.trim();
      const password = document.getElementById('memberPassword').value;

      try {
        if (!teamSelect.value) throw new Error('Please create a team first.');
        const pwError = validatePassword(password);
        if (pwError) throw new Error(pwError);
        if (findUser(email)) throw new Error('An account with this email already exists.');

        const member = addMember(teamSelect.value, { name, email, role });
        try {
          await registerUser({ name, email, password, role: ROLES.MEMBER });
        } catch (err) {
          removeMember(teamSelect.value, member.id);
          throw err;
        }
        memberForm.reset();
        showFeedback(`Registered ${name} and created login!`, 'success');
        renderTeamsList();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  }

  populateTeamDropdown();
  renderTeamsList();
  window.addEventListener('projecthub:data-changed', () => {
    populateTeamDropdown();
    renderTeamsList();
  });
}

document.addEventListener('DOMContentLoaded', initTeamManagement);
