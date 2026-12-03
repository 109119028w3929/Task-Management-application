import React from "react";
import { useEffect, useMemo, useState } from "react";
import api from "./api";

const emptyForm = {
  title: "", description: "", status: "To Do", priority: "Medium",
  due_date: "", assignee_id: ""
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: "", status: "", priority: "", assigneeId: "", sortBy: "created_at", order: "DESC"
  });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const params = useMemo(() => ({
    ...filters, page: pagination.page, limit: 5
  }), [filters, pagination.page]);

  async function loadUsers() {
    const response = await api.get("/users");
    setUsers(response.data);
  }

  async function loadStats() {
    const response = await api.get("/tasks/stats");
    setStats(response.data);
  }

  async function loadTasks() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/tasks", { params });
      setTasks(response.data.data);
      setPagination(current => ({ ...current, ...response.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load tasks");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUsers().catch(() => setError("Unable to load team members")); }, []);
  useEffect(() => { loadTasks(); }, [params]);
  useEffect(() => { loadStats().catch(() => setError("Unable to load dashboard")); }, []);

  function changeFilter(name, value) {
    setFilters(current => ({ ...current, [name]: value }));
    setPagination(current => ({ ...current, page: 1 }));
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyForm, assignee_id: users[0]?.id || "" });
    setShowForm(true);
  }

  function openEdit(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description || "",
      status: task.status,
      priority: task.priority,
      due_date: task.due_date?.slice(0, 10) || "",
      assignee_id: task.assignee_id
    });
    setShowForm(true);
  }

  function updateForm(name, value) {
    setForm(current => ({ ...current, [name]: value }));
  }

  async function saveTask(event) {
    event.preventDefault();
    setError("");
    try {
      const payload = { ...form, assignee_id: Number(form.assignee_id) };
      if (editingId) await api.put(`/tasks/${editingId}`, payload);
      else await api.post("/tasks", payload);
      setShowForm(false);
      setForm(emptyForm);
      await Promise.all([loadTasks(), loadStats()]);
    } catch (err) {
      const details = err.response?.data?.errors?.map(item => item.message).join(", ");
      setError(details || err.response?.data?.message || "Could not save task");
    }
  }

  async function deleteTask(id) {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      await Promise.all([loadTasks(), loadStats()]);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete task");
    }
  }

  const statCards = [
    ["Total tasks", stats.total ?? 0],
    ["To Do", stats.todo ?? 0],
    ["In Progress", stats.inProgress ?? 0],
    ["Completed", stats.completed ?? 0],
    ["Overdue", stats.overdue ?? 0]
  ];

  return (
    <main className="container">
      <header className="topbar">
        <div><p className="eyebrow">WORKSPACE</p><h1>Task Manager</h1><p className="muted">Plan work. Track progress. Deliver on time.</p></div>
        <button className="primary" onClick={openCreate}>+ Create task</button>
      </header>

      <section className="stats-grid">
        {statCards.map(([label, value]) => <article className="stat-card" key={label}>
          <span>{label}</span><strong>{value}</strong>
        </article>)}
      </section>

      {error && <div className="alert">{error}<button onClick={() => setError("")}>×</button></div>}

      <section className="panel">
        <div className="section-heading"><div><h2>Tasks</h2><p className="muted">Search, filter and manage your team's work.</p></div><span className="count">{pagination.total} tasks</span></div>
        <div className="filters">
          <input aria-label="Search title" placeholder="Search task title..." value={filters.search} onChange={e => changeFilter("search", e.target.value)} />
          <select value={filters.status} onChange={e => changeFilter("status", e.target.value)}>
            <option value="">All statuses</option><option>To Do</option><option>In Progress</option><option>Completed</option>
          </select>
          <select value={filters.priority} onChange={e => changeFilter("priority", e.target.value)}>
            <option value="">All priorities</option><option>Low</option><option>Medium</option><option>High</option>
          </select>
          <select value={filters.assigneeId} onChange={e => changeFilter("assigneeId", e.target.value)}>
            <option value="">All team members</option>{users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
          </select>
          <select value={`${filters.sortBy}:${filters.order}`} onChange={e => {
            const [sortBy, order] = e.target.value.split(":");
            setFilters(current => ({ ...current, sortBy, order }));
            setPagination(current => ({ ...current, page: 1 }));
          }}>
            <option value="created_at:DESC">Newest first</option><option value="created_at:ASC">Oldest first</option>
            <option value="due_date:ASC">Due date (earliest)</option><option value="due_date:DESC">Due date (latest)</option>
            <option value="title:ASC">Title A–Z</option><option value="priority:DESC">Priority</option>
          </select>
        </div>

        {loading ? <p className="empty">Loading tasks...</p> : tasks.length === 0 ? <p className="empty">No tasks found. Create a task or change your filters.</p> :
          <div className="table-wrap"><table>
            <thead><tr><th>Task</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Due date</th><th>Actions</th></tr></thead>
            <tbody>{tasks.map(task => <tr key={task.id}>
              <td><strong>{task.title}</strong><small>{task.description}</small></td>
              <td>{task.assignee_name || "Unassigned"}</td>
              <td><span className={`pill ${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span></td>
              <td><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></td>
              <td>{task.due_date}{task.due_date < new Date().toISOString().slice(0, 10) && task.status !== "Completed" ? <small className="overdue">Overdue</small> : null}</td>
              <td className="actions"><button className="text-button" onClick={() => openEdit(task)}>Edit</button><button className="text-button danger" onClick={() => deleteTask(task.id)}>Delete</button></td>
            </tr>)}</tbody>
          </table></div>
        }
        <div className="pagination">
          <button disabled={pagination.page <= 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>Previous</button>
          <span>Page {pagination.page} of {pagination.totalPages || 1}</span>
          <button disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>Next</button>
        </div>
      </section>

      <section className="panel team-panel">
        <div className="section-heading"><div><h2>Team members</h2><p className="muted">People available for task assignment.</p></div></div>
        <div className="team-list">{users.map(user => <div className="team-member" key={user.id}><div className="avatar">{user.name.split(" ").map(n => n[0]).slice(0, 2).join("")}</div><div><strong>{user.name}</strong><small>{user.email}</small></div></div>)}</div>
      </section>

      {showForm && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
        <form className="modal" onSubmit={saveTask}>
          <div className="section-heading"><h2>{editingId ? "Edit task" : "Create task"}</h2><button type="button" className="close" onClick={() => setShowForm(false)}>×</button></div>
          <label>Title<input required maxLength="150" value={form.title} onChange={e => updateForm("title", e.target.value)} /></label>
          <label>Description<textarea rows="3" value={form.description} onChange={e => updateForm("description", e.target.value)} /></label>
          <div className="form-row">
            <label>Status<select value={form.status} onChange={e => updateForm("status", e.target.value)}><option>To Do</option><option>In Progress</option><option>Completed</option></select></label>
            <label>Priority<select value={form.priority} onChange={e => updateForm("priority", e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label>
          </div>
          <div className="form-row">
            <label>Due date<input type="date" required value={form.due_date} onChange={e => updateForm("due_date", e.target.value)} /></label>
            <label>Assignee<select required value={form.assignee_id} onChange={e => updateForm("assignee_id", e.target.value)}><option value="">Select member</option>{users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>
          </div>
          <div className="modal-actions"><button type="button" className="secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="primary" type="submit">{editingId ? "Save changes" : "Create task"}</button></div>
        </form>
      </div>}
    </main>
  );
}

export default App;
