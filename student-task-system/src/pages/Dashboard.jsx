
import { useState } from "react";
import useTasks from "../hooks/useTasks";
import useStreaks from "../hooks/useStreaks";
import StreakSummary from "../components/StreakSummary";
import TaskDetails from "../components/TaskDetails";

import {
  Sprout,
  LayoutDashboard,
  ListTodo,
  CircleCheck,
  Clock3,
  Flame,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  UserRound,
  LogOut,
} from "lucide-react";

import "../App.css";


function getDateKey(value = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function Dashboard({ user, onLogout }) {
  const studentName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Student";

  const {
    tasks,
    history,
    loading,
    busy,
    error,
    realtimeStatus,
    refresh,
    createTask,
    updateTask,
    removeTask,
  } = useTasks(user.id);

  const [taskName, setTaskName] = useState("");
const [taskDescription, setTaskDescription] = useState("");
const [dueDate, setDueDate] = useState("");
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  // ========================================
  // TASK STATISTICS
  // ========================================

  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingTasks =
    totalTasks - completedTasks;

  // ========================================
  // PERSISTENT TASK STREAK
  // ========================================

 const {
  today,
  streak,
  dailyStreak,
  longestStreak,
  week,
} = useStreaks(tasks, history);

  const goal = 5;

  const progress = Math.min(
    (streak / goal) * 100,
    100
  );

  // ========================================
  // TASK SEARCH AND FILTERING
  // ========================================

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "completed" && task.completed) ||
      (filter === "pending" && !task.completed);

    return matchesSearch && matchesFilter;
  });

  // ========================================
  // CREATE OR EDIT TASK
  // ========================================

  async function saveTask(event) {
  event.preventDefault();

  const title = taskName.trim();

  if (!title || busy) return;

  const description =
    taskDescription.trim() || null;

  const deadline = dueDate || null;

  let success;

  if (editId) {
    success = await updateTask(editId, {
      title,
      description,
      due_date: deadline,
    });
  } else {
    success = await createTask(
      title,
      description,
      deadline
    );

    if (success) {
      setFilter("all");
      setSearch("");
    }
  }

  if (success) {
    closeForm();
  }
}

  // ========================================
  // COMPLETE OR UNCOMPLETE TASK
  // ========================================

  async function toggleTask(id) {
    if (busy) return;

    const task = tasks.find(
      (item) => item.id === id
    );

    if (!task) return;

    await updateTask(id, {
      completed: !task.completed,
    });
  }

  // ========================================
  // DELETE TASK
  // ========================================

  async function deleteTask(id) {
    if (busy) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this task?"
      )
    ) {
      return;
    }

    const success = await removeTask(id);

    if (success && editId === id) {
      closeForm();
    }
  }

  // ========================================
  // OPEN EDIT FORM
  // ========================================

  function editTask(task) {
  setTaskName(task.title);
  setTaskDescription(task.description || "");
  setDueDate(task.due_date || "");
  setEditId(task.id);
  setShowForm(true);
}

  // ========================================
  // CLOSE FORM
  // ========================================

  function closeForm() {
  setTaskName("");
  setTaskDescription("");
  setDueDate("");
  setEditId(null);
  setShowForm(false);
}

  const navigation = [
    { label: "All tasks", value: "all", Icon: LayoutDashboard },
    { label: "Pending", value: "pending", Icon: Clock3 },
    { label: "Completed", value: "completed", Icon: CircleCheck },
  ];

  const statistics = [
    {
      label: "Total tasks",
      value: totalTasks,
      Icon: ListTodo,
      colour: "bg-base-100",
      iconColour: "bg-primary/30",
    },
    {
      label: "Completed",
      value: completedTasks,
      Icon: CircleCheck,
      colour: "bg-base-300",
      iconColour: "bg-primary",
    },
    {
      label: "Pending",
      value: pendingTasks,
      Icon: Clock3,
      colour: "bg-secondary/30",
      iconColour: "bg-secondary",
    },
  ];

  return (
    <div className="min-h-screen bg-base-200 lg:flex">

      {/* Sidebar */}
      <aside className="bg-base-300 p-5 lg:w-64 lg:min-h-screen lg:flex lg:flex-col">

        <div className="flex items-center gap-3 mb-10">
          <div className="bg-primary rounded-xl p-3">
            <Sprout size={26} />
          </div>

          <div>
            <h1 className="font-bold text-xl">TaskBloom.</h1>
            <p className="text-xs opacity-60">Student workspace</p>
          </div>
        </div>

        <p className="text-xs font-bold uppercase tracking-widest opacity-50 mb-4">
          Workspace
        </p>

        <nav className="flex flex-wrap lg:flex-col gap-2">
          {navigation.map(({ label, value, Icon }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`btn justify-start ${
                filter === value ? "btn-primary" : "btn-ghost"
              }`}
              aria-pressed={filter === value}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className="hidden lg:block mt-auto">
          <div className="bg-secondary/70 rounded-2xl p-5 mb-5">
            <Sprout size={24} className="mb-3" />
            <h3 className="font-bold">Grow every day.</h3>
            <p className="text-sm mt-2 opacity-75">
              Small progress is still progress.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-primary rounded-full p-3">
              <UserRound size={20} />
            </div>
            <div>
              <p className="font-semibold">{studentName}</p>
              <p className="text-xs opacity-60">Personal workspace</p>
            </div>
          </div>
        </div>

      </aside>

      {/* Dashboard */}
      <main className="flex-1 min-w-0 p-5 md:p-10">

        <div className="max-w-6xl mx-auto">
 
        <StreakSummary
          dailyStreak={dailyStreak}
          longestStreak={longestStreak}
          week={week}
        />  
          <div className="flex justify-end mb-4">
  <div className="inline-flex items-center gap-2 text-xs font-semibold rounded-full bg-base-100 px-3 py-2 shadow-sm">
    <span
      className={`w-2 h-2 rounded-full ${
        realtimeStatus === "SUBSCRIBED"
          ? "bg-green-500 animate-pulse"
          : "bg-amber-400"
      }`}
    />

    {realtimeStatus === "SUBSCRIBED"
      ? "Live sync"
      : realtimeStatus === "CONNECTING"
        ? "Connecting..."
        : "Sync unavailable"}
  </div>
</div>

          {error && (
  <div
    className="alert alert-error mb-6"
    role="alert"
  >
    <span>{error}</span>

    <button
      type="button"
      className="btn btn-sm btn-ghost"
      onClick={refresh}
      disabled={busy}
    >
      Refresh
    </button>
  </div>
)}

{loading && (
  <div className="flex items-center gap-3 mb-6">
    <span className="loading loading-spinner text-accent" />

    <p className="text-sm opacity-60">
      Loading your workspace...
    </p>
  </div>
)}
          <header className="mb-8">

          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">

          <p className="text-sm opacity-60">
              My workspace / Overview
          </p>

          <button
          type="button"
          className="btn btn-ghost border border-base-300"
          onClick={onLogout}
                                    >
          <LogOut size={18} />
          Logout
          </button>

            </div>

          <h2 className="text-3xl md:text-4xl font-bold">
          Hello, {studentName}!
          </h2>

         <p className="opacity-60 mt-2">
          Let's make today a productive one.
          </p>

      </header>

          {/* Streak banner */}
          <section className="streak-banner bg-secondary rounded-2xl p-6 mb-6">

            <div className="flex flex-col md:flex-row md:items-center gap-5">

              <div className="flame-icon bg-white/50 rounded-2xl p-4 self-start">
                <Flame size={40} color="#B77920" />
              </div>

              <div className="flex-1">
                <p className="text-xs font-bold tracking-widest uppercase opacity-70">
                  Your momentum
                </p>

                <h2 className="text-3xl font-bold mt-1">
                  {streak}-task streak!
                </h2>

                <p className="text-sm mt-2 opacity-75">
                  {streak >= goal
                    ? "Daily goal achieved. Amazing work!"
                    : streak === 0
                    ? "Complete your first task today."
                    : "You're on a roll. Keep it going!"}
                </p>
              </div>

              <div className="md:w-56">
                <div className="flex justify-between text-sm font-semibold mb-2">
                  <span>Daily goal</span>
                  <span>{streak} / {goal}</span>
                </div>

                <progress
                  className="progress progress-primary w-full"
                  value={progress}
                  max={100}
                  aria-label="Daily task completion goal"
                />

                <p className="text-xs mt-2 opacity-70">
                  {streak >= goal
                    ? "Milestone unlocked!"
                    : `${goal - streak} more tasks to your goal`}
                </p>
              </div>

            </div>

          </section>

          {/* Statistics */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">

            {statistics.map(({ label, value, Icon, colour, iconColour }) => (
              <div
                key={label}
                className={`card ${colour} border border-base-300 dashboard-card`}
              >
                <div className="card-body">

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium opacity-70">
                      {label}
                    </span>

                    <div className={`${iconColour} rounded-xl p-3`}>
                      <Icon size={20} />
                    </div>
                  </div>

                  <p className="text-4xl font-bold">{value}</p>

                </div>
              </div>
            ))}

          </section>

          {/* Tasks */}
          <section>

            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">

              <div>
                <h2 className="text-2xl font-bold">My tasks</h2>
                <p className="text-sm opacity-60 mt-1">
                  Organize your work, one task at a time.
                </p>
              </div>

              <button
                className="btn btn-primary btn-3d"
                disabled={busy || loading}
                onClick={() => {
                  setEditId(null);
                  setTaskName("");
                  setShowForm(true);
                }}
              >
                <Plus size={19} />
                Add task
              </button>

            </div>

            <div className="card bg-base-100 border border-base-300 dashboard-card">

              <div className="card-body">

                {/* Search and filters */}
                <div className="flex flex-col md:flex-row md:justify-between gap-4 mb-4">

                  <div className="flex flex-wrap gap-1">
                    {navigation.map(({ label, value }) => (
                      <button
                        key={value}
                        className={`btn btn-sm ${
                          filter === value
                            ? "btn-primary"
                            : "btn-ghost"
                        }`}
                        onClick={() => setFilter(value)}
                        aria-pressed={filter === value}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <label className="input w-full md:w-56">
                    <Search size={17} className="opacity-50" />

                    <input
                      type="search"
                      placeholder="Search tasks..."
                      aria-label="Search tasks"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </label>

                </div>

                {/* Task list */}
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="task-row flex items-center gap-3 border-b border-base-300 py-4"
                  >

                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary"
                      checked={task.completed}
                       disabled={busy || loading}
                      onChange={() => toggleTask(task.id)}
                      aria-label={`Mark ${task.title} ${
                        task.completed ? "pending" : "completed"
                      }`}
                    />

                    <div className="flex-1 min-w-0">
                      <p
                        className={`font-medium wrap-break-word ${
                          task.completed
                            ? "line-through opacity-40"
                            : ""
                        }`}
                      >
                        <span className="block">
  {task.title}
</span>

<TaskDetails
  task={task}
  today={today}
/>
                      </p>

                      <span className="text-xs opacity-50">
                        {task.completed ? "Completed" : "Pending"}
                      </span>
                    </div>

                    <button
                      className="btn btn-ghost btn-sm btn-square"
                       disabled={busy || loading}
                      onClick={() => editTask(task)}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      className="btn btn-ghost btn-sm btn-square text-error-content"
                       disabled={busy || loading}
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>
                ))}

                {!loading && !error && filteredTasks.length === 0 && (
                  <div className="text-center py-14">

                    <ListTodo size={42} className="mx-auto mb-4 opacity-30" />

                    <h3 className="font-semibold">No tasks found</h3>

                    <p className="text-sm opacity-50 mt-2">
                      Add a new task or change your filters.
                    </p>

                  </div>
                )}

              </div>

            </div>

          </section>

        </div>

      </main>

      {/* Add / Edit task modal */}
      {showForm && (
        <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="task-form-title">

          <div className="modal-box">

            <button
              className="btn btn-sm btn-circle btn-ghost absolute right-3 top-3"
              onClick={closeForm}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <h3 id="task-form-title" className="text-xl font-bold mb-2">
              {editId ? "Edit task" : "Create a new task"}
            </h3>

            <p className="text-sm opacity-60 mb-6">
              Every small step counts.
            </p>

            <form onSubmit={saveTask}>

              <label htmlFor="task-title" className="text-sm font-semibold">
                Task name
              </label>

              <input
                id="task-title"
                className="input w-full mt-2"
                placeholder="What do you need to do?"
                value={taskName}
                onChange={(event) => setTaskName(event.target.value)}
                maxLength={100}
                required
                autoFocus
              />

            {error && (
  <div className="alert alert-error text-sm mt-4" role="alert">
    {error}
  </div>
)}

          {/* Optional task description */}

<div className="mt-4">
  <label
    htmlFor="task-description"
    className="block text-sm font-semibold mb-2"
  >
    Description
    <span className="font-normal opacity-50 ml-1">
      (optional)
    </span>
  </label>

  <textarea
    id="task-description"
    className="textarea w-full"
    placeholder="Add some details about your task..."
    rows={3}
    maxLength={1000}
    value={taskDescription}
    onChange={(e) =>
      setTaskDescription(e.target.value)
    }
    disabled={busy}
  />

  <p className="text-xs opacity-40 text-right mt-1">
    {taskDescription.length}/1000
  </p>
</div>

{/* Optional due date */}

<div className="mt-4">
  <label
    htmlFor="task-due-date"
    className="block text-sm font-semibold mb-2"
  >
    Due date
    <span className="font-normal opacity-50 ml-1">
      (optional)
    </span>
  </label>

  <input
    id="task-due-date"
    type="date"
    className="input w-full"
    value={dueDate}
    onChange={(e) => setDueDate(e.target.value)}
    disabled={busy}
  />

  {dueDate && (
    <button
      type="button"
      className="text-xs text-[#6D4CC3] font-semibold mt-2 cursor-pointer"
      onClick={() => setDueDate("")}
      disabled={busy}
    >
      Remove deadline
    </button>
  )}

  <p className="text-xs opacity-50 mt-2">
    Leave empty if this task has no deadline.
  </p>
</div>

              <div className="modal-action">

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
        type="submit"
          className="btn btn-primary btn-3d"
          disabled={busy || !taskName.trim()}
          >
          {busy ? (
          <>
         <span className="loading loading-spinner loading-sm" />
          Saving...
          </>
  ) : (
    editId ? "Save changes" : "Add task"
  )}
</button>

              </div>

            </form>

          </div>

          <button
            className="modal-backdrop"
            onClick={closeForm}
            aria-label="Dismiss dialog"
          >
            Close
          </button>

        </div>
      )}

    </div>
  );
}

export default Dashboard;
