/**
 * ProjectHub - Team & member management (needs data.js, auth.js)
 * Changes go through the permission-checked functions in data.js.
 */

function initTeamManagement() {
  const teamsContainer = document.getElementById('teamsContainer');
  const teamSelect = document.getElementById('teamSelect');
  const teamForm = document.getElementById('teamForm');
  const memberForm = document.getElementById('memberForm');

  if (!teamsContainer) return;

  const canManageTeams = can('manageTeams');
  const canManageMembers = can('manageMembers');

  const reportError = (err) => alert(err && err.message ? err.message : 'Something went wrong.');

  // Render dropdown options based on teamsArray
  function populateTeamDropdown() {
    if (!teamSelect) return;
    teamSelect.innerHTML = '';
    teamsArray.forEach((team) => {
      const opt = document.createElement('option');
      opt.value = team.id;
      opt.textContent = team.name;
      teamSelect.appendChild(opt);
    });
  }

  // Render all teams and their registered members from array to DOM
  function renderTeamsList() {
    teamsContainer.innerHTML = '';

    teamsArray.forEach((team) => {
      const card = document.createElement('article');
      card.className = 'team-card';

      // Card Header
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

      // Team Description
      const desc = document.createElement('p');
      desc.className = 'team-desc-text';
      desc.textContent = team.description;
      card.appendChild(desc);

      // Members List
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

  // Delete team / remove member (buttons only exist for managers, and data.js re-checks the role)
  teamsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    try {
      if (btn.dataset.action === 'delete-team') {
        if (!confirm('Delete this team and all of its tasks? Members of the team will lose their login.')) return;
        deleteTeam(btn.dataset.teamId);
      } else if (btn.dataset.action === 'remove-member') {
        if (!confirm('Remove this member? They will lose their login and be unassigned from their tasks.')) return;
        removeMember(btn.dataset.teamId, Number(btn.dataset.memberId));
      }
      populateTeamDropdown();
      renderTeamsList();
    } catch (err) {
      reportError(err);
    }
  });

  // Event Listener: Add New Team
  if (teamForm) {
    teamForm.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        addTeam({
          name: document.getElementById('teamName').value,
          description: document.getElementById('teamDesc').value
        });
        teamForm.reset();
        populateTeamDropdown();
        renderTeamsList();
      } catch (err) {
        reportError(err);
      }
    });
  }

  // Event Listener: Register New Member to a Team (also creates their login)
  if (memberForm) {
    memberForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('memberName').value.trim();
      const email = document.getElementById('memberEmail').value.trim();
      const role = document.getElementById('memberRole').value.trim();
      const password = document.getElementById('memberPassword').value;

      try {
        const pwError = validatePassword(password);
        if (pwError) throw new Error(pwError);
        if (findUser(email)) throw new Error('An account with this email already exists.');

        const member = addMember(teamSelect.value, { name, email, role });
        try {
          await registerUser({ name, email, password, role: ROLES.MEMBER });
        } catch (err) {
          removeMember(teamSelect.value, member.id); // roll back so team and logins stay in sync
          throw err;
        }
        memberForm.reset();
        renderTeamsList();
      } catch (err) {
        reportError(err);
      }
    });
  }

  populateTeamDropdown();
  renderTeamsList();
}

document.addEventListener('DOMContentLoaded', initTeamManagement);
