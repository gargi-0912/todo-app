import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getTasks, createTask, updateTask, deleteTask } from "../api/tasks";
import TaskItem from "../components/TaskItem";
import TaskEditModal from "../components/TaskEditModal";

export default function TasksPage() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("active"); // active | completed | all
  const [editingTask, setEditingTask] = useState(null);
  const [error, setError] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [newDue, setNewDue] = useState("");
  const [adding, setAdding] = useState(false);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const { data } = await getTasks();
      const results = Array.isArray(data) ? data : data.results;
      setTasks(results || []);
    } catch {
      setError("Couldn't load your tasks. Try refreshing the page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      const { data } = await createTask({
        title: newTitle.trim(),
        priority: newPriority,
        due_date: newDue || null,
      });
      setTasks((prev) => [data, ...prev]);
      setNewTitle("");
      setNewDue("");
      setNewPriority("medium");
    } catch {
      setError("Couldn't add the task. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (task) => {
    const updated = { ...task, completed: !task.completed };
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    try {
      await updateTask(task.id, { completed: updated.completed });
    } catch {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      setError("Couldn't update the task.");
    }
  };

  const handleDelete = async (task) => {
    const prevTasks = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    try {
      await deleteTask(task.id);
    } catch {
      setTasks(prevTasks);
      setError("Couldn't delete the task.");
    }
  };

  const handleSaveEdit = async (id, payload) => {
    const { data } = await updateTask(id, payload);
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)));
  };

  const filteredTasks = useMemo(() => {
    if (filter === "active") return tasks.filter((t) => !t.completed);
    if (filter === "completed") return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const activeCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="app-shell">
      <div className="topbar">
        <div>
          <p className="brand-eyebrow">Ledger</p>
          <h1 className="brand-title">Tasks</h1>
        </div>
        <div className="topbar-right">
          <span className="user-chip">@{user?.username}</span>
          <button className="link-btn" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
      <p className="subtitle">
        {activeCount} open, {completedCount} done
      </p>

      {error && <div className="error-banner">{error}</div>}

      <form className="quick-add" onSubmit={handleQuickAdd}>
        <input
          type="text"
          placeholder="Add a task and press enter…"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <input type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} />
        <button className="btn" type="submit" disabled={adding}>
          {adding ? "Adding…" : "Add"}
        </button>
      </form>

      <div className="tabs">
        <button className={`tab ${filter === "active" ? "active" : ""}`} onClick={() => setFilter("active")}>
          Active <span className="count">{activeCount}</span>
        </button>
        <button className={`tab ${filter === "completed" ? "active" : ""}`} onClick={() => setFilter("completed")}>
          Completed <span className="count">{completedCount}</span>
        </button>
        <button className={`tab ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>
          All <span className="count">{tasks.length}</span>
        </button>
      </div>

      {loading ? (
        <div className="loading-state">Loading tasks…</div>
      ) : filteredTasks.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">Nothing here</p>
          <p>
            {filter === "completed"
              ? "Completed tasks will show up here."
              : "Add your first task above to get started."}
          </p>
        </div>
      ) : (
        <div className="task-list">
          {filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={handleToggle}
              onEdit={setEditingTask}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {editingTask && (
        <TaskEditModal task={editingTask} onClose={() => setEditingTask(null)} onSave={handleSaveEdit} />
      )}
    </div>
  );
}
