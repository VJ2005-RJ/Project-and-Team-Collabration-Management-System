/* ProjectHub - React 18 + JSX + Babel + Hash Router + Flux Unidirectional Store */
const { useState, useEffect, useMemo } = React;

/**
 * Class Component (ErrorBoundary) demonstrating React Component lifecycle & error catching
 */
class WorkspaceErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error ? error.message : 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="alert alert-danger">
          <strong>Workspace Error:</strong> {this.state.message}
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Flux Hook: subscribes to projectHubDispatcher & dispatches actions through RBAC-checked data.js
 */
function useFluxProjectStore() {
  const [snapshot, setSnapshot] = useState(() => ({
    projects: projectsArray.slice(),
    teams: teamsArray.slice(),
    tasks: tasksArray.slice(),
    activity: activityArray.slice()
  }));

  useEffect(() => {
    const sync = () => {
      setSnapshot({
        projects: projectsArray.slice(),
        teams: teamsArray.slice(),
        tasks: tasksArray.slice(),
        activity: activityArray.slice()
      });
    };

    const unsubscribe = projectHubDispatcher.subscribe(sync);
    window.addEventListener('projecthub:data-changed', sync);
    return () => {
      unsubscribe();
      window.removeEventListener('projecthub:data-changed', sync);
    };
  }, []);

  const dispatch = (action) => {
    switch (action.type) {
      case 'ADD_TASK':
        addTask(action.payload);
        break;
      case 'TOGGLE_TASK':
        setTaskDone(action.payload.id, action.payload.done);
        break;
      case 'DELETE_TASK':
        deleteTask(action.payload.id);
        break;
      default:
        break;
    }
  };

  return { snapshot, dispatch };
}

/**
 * Lightweight Hash Router Hook (#/kanban, #/analytics, #/activity)
 */
function useHashRoute(defaultRoute = '/kanban') {
  const parseHash = () => {
    const raw = window.location.hash.replace(/^#/, '');
    return raw || defaultRoute;
  };

  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextRoute) => {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
  };

  return [route, navigate];
}

/* ---------- Reusable Components with Props ---------- */

function MetricCard({ label, value, note }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      <span className="stat-note">{note}</span>
    </div>
  );
}

function StatusBadge({ done }) {
  return (
    <span className={`status ${done ? 'completed' : 'progress'}`}>
      {done ? 'Completed' : 'In Progress'}
    </span>
  );
}

function QuickTaskForm({ teams, projects, onAdd }) {
  const [title, setTitle] = useState('');
  const [teamId, setTeamId] = useState(teams[0] ? teams[0].id : '');
  const [projectId, setProjectId] = useState(projects[0] ? projects[0].id : '');
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState('medium');
  const [error, setError] = useState('');

  const selectedTeam = teams.find((t) => t.id === teamId) || teams[0];
  const members = selectedTeam ? selectedTeam.members : [];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    try {
      onAdd({ title, teamId, projectId, assignedTo, priority });
      setTitle('');
      setAssignedTo('');
      showFeedback('Task added via React Flux Store!', 'success');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card p-4 mb-4" style={{ borderRadius: '16px' }}>
      <h2 className="h5 mb-3">Quick Add Task (Controlled React Form)</h2>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <div className="row g-3">
        <div className="col-md-4">
          <label className="form-label fw-semibold" htmlFor="rxTitle">Task Title</label>
          <input
            id="rxTitle"
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Implement React Router"
            required
          />
        </div>
        <div className="col-md-2">
          <label className="form-label fw-semibold" htmlFor="rxTeam">Team</label>
          <select
            id="rxTeam"
            className="form-select"
            value={teamId}
            onChange={(e) => {
              setTeamId(e.target.value);
              setAssignedTo('');
            }}
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div className="col-md-2">
          <label className="form-label fw-semibold" htmlFor="rxMember">Assignee</label>
          <select
            id="rxMember"
            className="form-select"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.email}>{m.name}</option>
            ))}
          </select>
        </div>
        <div className="col-md-2">
          <label className="form-label fw-semibold" htmlFor="rxProject">Project</label>
          <select
            id="rxProject"
            className="form-select"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">General</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>
        <div className="col-md-2 d-flex flex-column justify-content-end">
          <label className="form-label fw-semibold" htmlFor="rxPriority">Priority</label>
          <div className="d-flex gap-2">
            <select
              id="rxPriority"
              className="form-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button type="submit" className="btn btn-primary px-3">Add</button>
          </div>
        </div>
      </div>
    </form>
  );
}

function KanbanColumn({ title, items, teams, user, canManage, onToggle, onDelete }) {
  return (
    <div className="col-lg-6">
      <div className="card p-3 h-100" style={{ borderRadius: '16px' }}>
        <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
          <h3 className="h5 mb-0">{title}</h3>
          <span className="badge ph-badge">{items.length}</span>
        </div>
        <div className="d-flex flex-column gap-2">
          {items.length === 0 ? (
            <p className="text-muted fst-italic mb-0 py-3 text-center">No tasks in this column.</p>
          ) : (
            items.map((task) => {
              const team = teams.find((t) => t.id === task.teamId);
              const isOwn = task.assignedTo && task.assignedTo.toLowerCase() === user.email.toLowerCase();
              const canToggle = canManage || isOwn;

              return (
                <div key={task.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center gap-2 flex-wrap">
                  <div>
                    <div className="fw-semibold">{task.title}</div>
                    <small className="text-muted">
                      {team ? team.name : 'Unknown'} &bull; {task.assignedTo || 'Unassigned'} &bull; Priority: {task.priority || 'medium'}
                    </small>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <StatusBadge done={task.done} />
                    {canToggle && (
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() => onToggle(task)}
                      >
                        {task.done ? 'Reopen' : 'Mark Done'}
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        className="btn-danger-sm"
                        onClick={() => onDelete(task)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function AnalyticsView({ projects, teams, tasks, canViewReports }) {
  if (!canViewReports) {
    return (
      <div className="alert alert-warning">
        Team-wide analytics reports require the <strong>Manager</strong> role (<code>viewReports</code> permission). Switch to the Kanban Board or Activity tabs.
      </div>
    );
  }

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <div className="card p-4 h-100" style={{ borderRadius: '16px' }}>
          <h3 className="h5 mb-3">Project Completion Breakdown</h3>
          {projects.map((p) => {
            const pct = getProjectProgress(p);
            return (
              <div key={p.id} className="mb-3">
                <div className="d-flex justify-content-between small fw-semibold mb-1">
                  <span>{p.title}</span>
                  <span>{pct}%</span>
                </div>
                <div className="progress" style={{ height: '10px' }}>
                  <div
                    className={`progress-bar ${pct === 100 ? 'bg-success' : ''}`}
                    role="progressbar"
                    style={{ width: `${pct}%`, backgroundColor: pct === 100 ? undefined : 'var(--teal)' }}
                    aria-valuenow={pct}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="col-lg-5">
        <div className="card p-4 h-100" style={{ borderRadius: '16px' }}>
          <h3 className="h5 mb-3">Workload by Team</h3>
          <ul className="list-group list-group-flush">
            {teams.map((team) => {
              const teamTasks = tasks.filter((t) => t.teamId === team.id);
              const done = teamTasks.filter((t) => t.done).length;
              return (
                <li key={team.id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                  <div>
                    <div className="fw-semibold">{team.name}</div>
                    <small className="text-muted">{team.members.length} members</small>
                  </div>
                  <span className="badge ph-badge">{done} / {teamTasks.length} tasks done</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ActivityView({ activity }) {
  return (
    <div className="card p-4" style={{ borderRadius: '16px' }}>
      <h3 className="h5 mb-3">Recent Audit Log (Prototype + Flux Events)</h3>
      <ul className="list-group list-group-flush">
        {activity.length === 0 ? (
          <li className="list-group-item text-muted">No recorded activity yet.</li>
        ) : (
          activity.slice(0, 12).map((entry) => (
            <li key={entry.id} className="list-group-item d-flex justify-content-between align-items-center gap-2 px-0">
              <div>
                <div className="fw-semibold">{entry.detail}</div>
                <small className="text-muted">{entry.actor} &bull; {new Date(entry.timestamp).toLocaleString()}</small>
              </div>
              <span className="badge ph-badge">{entry.action}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function ReactWorkspaceApp() {
  const user = getSession();
  const { snapshot, dispatch } = useFluxProjectStore();
  const [route, navigate] = useHashRoute('/kanban');

  if (!user) return null;

  const canManage = can('manageTasks');
  const canViewReports = can('viewReports');

  const stats = useMemo(() => {
    const done = snapshot.tasks.filter((t) => t.done).length;
    const total = snapshot.tasks.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return {
      projects: snapshot.projects.length,
      totalTasks: total,
      doneTasks: done,
      completionRate: `${pct}%`
    };
  }, [snapshot]);

  const todoTasks = snapshot.tasks.filter((t) => !t.done);
  const doneTasks = snapshot.tasks.filter((t) => t.done);

  const handleToggle = (task) => {
    try {
      dispatch({ type: 'TOGGLE_TASK', payload: { id: task.id, done: !task.done } });
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  };

  const handleDelete = async (task) => {
    const ok = await openConfirmModal({
      title: 'Delete Task',
      message: `Delete "${task.title}"?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) return;
    try {
      dispatch({ type: 'DELETE_TASK', payload: { id: task.id } });
      showFeedback('Task deleted.', 'success');
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>React.js Workspace</h1>
          <p>Interactive Kanban Board, Analytics Reports &amp; Flux Store synced with ProjectHub</p>
        </div>
        <div className="btn-group" role="tablist" aria-label="Workspace views">
          <button
            type="button"
            className={`btn btn-sm ${route === '/kanban' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => navigate('/kanban')}
          >
            Kanban Board
          </button>
          <button
            type="button"
            className={`btn btn-sm ${route === '/analytics' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => navigate('/analytics')}
          >
            Analytics
          </button>
          <button
            type="button"
            className={`btn btn-sm ${route === '/activity' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => navigate('/activity')}
          >
            Activity Log
          </button>
        </div>
      </div>

      <section className="stats" aria-label="Workspace metrics">
        <MetricCard label="Projects" value={String(stats.projects).padStart(2, '0')} note="Active initiatives" />
        <MetricCard label="Total tasks" value={String(stats.totalTasks).padStart(2, '0')} note="Tracked across teams" />
        <MetricCard label="Completed" value={String(stats.doneTasks).padStart(2, '0')} note="Marked done" />
        <MetricCard label="Completion rate" value={stats.completionRate} note="Live task ratio" />
      </section>

      {route === '/kanban' && (
        <div>
          {canManage && (
            <QuickTaskForm
              teams={snapshot.teams}
              projects={snapshot.projects}
              onAdd={(payload) => dispatch({ type: 'ADD_TASK', payload })}
            />
          )}
          <div className="row g-4">
            <KanbanColumn
              title="In Progress"
              items={todoTasks}
              teams={snapshot.teams}
              user={user}
              canManage={canManage}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
            <KanbanColumn
              title="Completed"
              items={doneTasks}
              teams={snapshot.teams}
              user={user}
              canManage={canManage}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          </div>
        </div>
      )}

      {route === '/analytics' && (
        <AnalyticsView
          projects={snapshot.projects}
          teams={snapshot.teams}
          tasks={snapshot.tasks}
          canViewReports={canViewReports}
        />
      )}

      {route === '/activity' && <ActivityView activity={snapshot.activity} />}
    </div>
  );
}

const mountNode = document.getElementById('reactWorkspaceRoot');
if (mountNode && typeof ReactDOM !== 'undefined') {
  ReactDOM.createRoot(mountNode).render(
    <WorkspaceErrorBoundary>
      <ReactWorkspaceApp />
    </WorkspaceErrorBoundary>
  );
}
