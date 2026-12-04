import { useState, lazy, Suspense } from "react";

import {
  Sprout,
  Flame,
  Plus,
  Pencil,
  Trash2,
  Search,
  Folder,
  FolderPlus,
  LayoutDashboard,
  ListTodo,
  CircleCheck,
  Clock,
  CalendarDays,
  LogOut,
  X,
  Menu,
} from "lucide-react";

import useTasks from "../hooks/useTasks";
import useTheme from "../hooks/useTheme";


import { Settings as SettingsIcon } from "lucide-react";
import "../theme.css";
import useStreaks from "../hooks/useStreaks";
import StreakSummary from "../components/StreakSummary";
import TaskDetails from "../components/TaskDetails";

import "../App.css";
import "../refinements.css";

import TaskToast from "../components/TaskToast";
import WorkspaceSkeleton from "../components/WorkspaceSkeleton";
import AccessibleModal from "../components/AccessibleModal";

const TaskCalendar = lazy(
  () => import("../components/TaskCalendar")
);

const WorkspaceSettings = lazy(
  () => import("../components/WorkspaceSettings")
);

const colours = {
  lavender: {
    name: "Lavender",
    bg: "#EDE9FE",
    accent: "#A78BFA",
  },
  yellow: {
    name: "Butter yellow",
    bg: "#FFF5D0",
    accent: "#D4B34E",
  },
  mint: {
    name: "Mint",
    bg: "#DDF4E7",
    accent: "#62AF88",
  },
  pink: {
    name: "Blush pink",
    bg: "#FCE7F3",
    accent: "#DB8EB5",
  },
  blue: {
    name: "Baby blue",
    bg: "#DBEAFE",
    accent: "#7CA6E8",
  },
};

const emptyTask = {
  title: "",
  description: "",
  due_date: "",
  subject_id: "",
};

export default function Dashboard({ user, onLogout }) {
  const studentName =
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "") ||
    user.email?.split("@")[0] ||
    "Student";

  const {
    tasks,
    history,
    subjects,
    loading,
    busy,
    error,
    realtimeStatus,
    refresh,
    createTask,
    updateTask,
    removeTask,
    createSubject,
    updateSubject,
    removeSubject,
  } = useTasks(user.id);

  const {
    today,
    streak,
    dailyStreak,
    longestStreak,
    week,
  } = useStreaks(tasks, history);

  const [view, setView] = useState("dashboard");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [taskForm, setTaskForm] = useState(emptyTask);
  const [taskModal, setTaskModal] = useState(false);
  const [taskId, setTaskId] = useState(null);

  const [folderModal, setFolderModal] = useState(false);
  const [folderId, setFolderId] = useState(null);
  const [folderName, setFolderName] = useState("");
  const [folderColour, setFolderColour] = useState("lavender");

  const [confirmation, setConfirmation] = useState(null);
  const [toast, setToast] = useState(null);

  function notify(title, message = "") {
    setToast({ title, message });
  }

  const savedTheme = ["light", "dark", "system"].includes(
    user.user_metadata?.theme
  ) ? user.user_metadata.theme : "light";

  const savedGoal = Number(user.user_metadata?.daily_goal);

  const preferences = {
    theme: savedTheme,
    goal: Number.isInteger(savedGoal) &&
      savedGoal >= 1 && savedGoal <= 50
        ? savedGoal
        : 5,
  };

  const [previewTheme, setPreviewTheme] = useState(null);

  useTheme(previewTheme ?? preferences.theme);

  const goal = preferences.goal;
  const progress = Math.min(streak / goal * 100, 100);

  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.length - completed;

  const overdue = tasks.filter(task =>
    !task.completed &&
    task.due_date &&
    task.due_date < today
  ).length;

  const selectedFolder = subjects.find(subject => subject.id === view);

  const navigation = [
    { id: "dashboard", name: "Dashboard", icon: LayoutDashboard },
    { id: "all", name: "All tasks", icon: ListTodo },
    { id: "upcoming", name: "Upcoming", icon: CalendarDays },
    { id: "calendar", name: "Calendar", icon: CalendarDays },
    { id: "completed", name: "Completed", icon: CircleCheck },
    { id: "unassigned", name: "No folder", icon: Folder },
  ];

  function navigate(next) {
    setView(next);
    setFilter("all");
    setSearch("");
    setSidebarOpen(false);
  }

  const visibleTasks = tasks.filter(task => {
    if (view === "completed" && !task.completed) return false;

    if (
      view === "upcoming" &&
      !task.due_date
    ) return false;

    if (view === "unassigned" && task.subject_id) return false;

    if (selectedFolder && task.subject_id !== selectedFolder.id) {
      return false;
    }

    if (filter === "pending" && task.completed) return false;
    if (filter === "completed" && !task.completed) return false;

    const text = `${task.title} ${task.description || ""}`;

    return text.toLowerCase().includes(search.toLowerCase());
  }).sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    return (a.due_date || "9999-12-31")
      .localeCompare(b.due_date || "9999-12-31");
  });

  function openTask(task = null) {
    setTaskId(task?.id || null);

    setTaskForm(task ? {
      title: task.title,
      description: task.description || "",
      due_date: task.due_date || "",
      subject_id: task.subject_id || "",
    } : {
      ...emptyTask,
      subject_id: selectedFolder?.id || "",
    });

    setTaskModal(true);
  }

  async function saveTask(event) {
    event.preventDefault();

    const title = taskForm.title.trim();

    if (!title || busy) return;

    const fields = {
      title,
      description: taskForm.description.trim() || null,
      due_date: taskForm.due_date || null,
      subject_id: taskForm.subject_id || null,
    };

    const success = taskId
      ? await updateTask(taskId, fields)
      : await createTask(
          fields.title,
          fields.description,
          fields.due_date,
          fields.subject_id
        );

    if (success) {
      notify(
        taskId ? "Task updated!" : "Task created!",
        taskId
          ? "Your changes have been saved."
          : "You're one step closer to your goal."
      );

      setTaskModal(false);
      setFilter("all");
      setSearch("");
    }
  }

  async function toggleTask(task) {
    if (busy) return;

    const success = await updateTask(task.id, {
      completed: !task.completed,
    });

    if (success) {
      notify(
        task.completed
          ? "Task reopened"
          : "Task completed!",
        task.completed
          ? "Moved back to your pending tasks."
          : "One more step towards your goal."
      );
    }
  }

  function openFolder(folder = null) {
    setFolderId(folder?.id || null);
    setFolderName(folder?.name || "");
    setFolderColour(folder?.colour || "lavender");
    setFolderModal(true);
  }

  async function saveFolder(event) {
    event.preventDefault();

    if (!folderName.trim() || busy) return;

    const success = folderId
      ? await updateSubject(folderId, {
          name: folderName.trim(),
          colour: folderColour,
        })
      : await createSubject(folderName.trim(), folderColour);

    if (success) {
      notify(
        folderId ? "Folder updated!" : "Folder created!",
        "Your workspace is ready to organize."
      );

      setFolderModal(false);
    }
  }

  async function confirmDelete() {
    if (!confirmation || busy) return;

    const success = confirmation.type === "folder"
      ? await removeSubject(confirmation.id)
      : await removeTask(confirmation.id);

    if (success) {
      notify(
        confirmation.type === "folder"
          ? "Folder deleted"
          : "Task deleted",
        confirmation.type === "folder"
          ? "Its tasks have been moved to No folder."
          : "The task has been removed."
      );

      if (view === confirmation.id) navigate("dashboard");
      setConfirmation(null);
    }
  }

  const pageTitle = (view === "settings" ? "Settings" : null) ||
    selectedFolder?.name ||
    navigation.find(item => item.id === view)?.name ||
    "All tasks";

  return (
    <div className="taskbloom-workspace min-h-screen bg-base-200">

      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-30 bg-base-100 border-b border-base-300 p-4 flex items-center gap-3">
        <button
          type="button"
          className="btn btn-ghost btn-square"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Menu />
        </button>

        <Sprout className="text-[#8B5CF6]" />

        <h1 className="font-bold text-xl">TaskBloom.</h1>
      </header>

      {sidebarOpen && (
        <button
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 w-64 bg-base-100
        border-r border-base-300 p-5 z-50
        flex flex-col overflow-y-auto
        transition-transform duration-200
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
      `}>

        <div className="flex items-center gap-3 mb-10">
          <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center">
            <Sprout className="text-[#59409A]" size={27} />
          </div>

          <div>
            <h1 className="font-bold text-xl">TaskBloom.</h1>
            <p className="text-xs opacity-50">Student workspace</p>
          </div>

          <button
            className="lg:hidden ml-auto"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs font-bold opacity-40 mb-3">
          WORKSPACE
        </p>

        <nav className="space-y-1">
          {navigation.map(item => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`
                flex items-center gap-3 w-full rounded-xl p-3 text-sm
                ${view === item.id
                  ? "bg-primary/30 font-semibold"
                  : "hover:bg-base-200"}
              `}
            >
              <item.icon size={19} />
              {item.name}
            </button>
          ))}
        </nav>

        <div className="divider" />

        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold opacity-40">
            MY SUBJECTS
          </p>

          <button
            onClick={() => openFolder()}
            disabled={busy || loading}
            className="btn btn-ghost btn-xs"
            aria-label="Create folder"
          >
            <Plus size={17} />
          </button>
        </div>

        <nav className="space-y-1">
          {subjects.map(subject => (
            <button
              key={subject.id}
              onClick={() => navigate(subject.id)}
              className={`
                flex items-center gap-3 w-full p-3 rounded-xl text-sm
                ${view === subject.id
                  ? "bg-primary/30 font-semibold"
                  : "hover:bg-base-200"}
              `}
            >
              <Folder
                size={19}
                style={{ color: colours[subject.colour]?.accent }}
              />
              <span className="truncate">{subject.name}</span>
            </button>
          ))}

          {!subjects.length && (
            <p className="text-xs opacity-50 p-3">
              Create a folder to organize your subjects.
            </p>
          )}
        </nav>

        <div className="mt-auto pt-8">

          <button
            type="button"
            onClick={() => navigate("settings")}
            className={`flex items-center gap-3 w-full rounded-xl p-3 mb-4 text-sm ${
              view === "settings"
                ? "bg-primary/30 font-semibold"
                : "hover:bg-base-200"
            }`}
          >
            <SettingsIcon size={19} />
            Settings
          </button>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center font-bold text-primary-content">
              {studentName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">
                {studentName}
              </p>
              <p className="text-xs opacity-50">Student</p>
            </div>
          </div>

          <button
            className="btn btn-ghost w-full justify-start"
            onClick={onLogout}
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <main className="lg:ml-64 p-4 md:p-8">
        <div className="taskbloom-page max-w-6xl mx-auto">

          <div className="taskbloom-header flex justify-between items-start gap-3 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold break-words">
                {view === "dashboard"
                  ? `Hello, ${studentName}!`
                  : pageTitle}
              </h2>

              <p className="text-sm opacity-50 mt-2">
                Small steps, big progress.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full bg-base-100 px-3 py-2 shadow-sm text-xs whitespace-nowrap">
              <span className={`w-2 h-2 rounded-full ${
                realtimeStatus === "SUBSCRIBED"
                  ? "bg-green-500 animate-pulse"
                  : "bg-amber-400"
              }`} />

              {realtimeStatus === "SUBSCRIBED"
                ? "Live sync"
                : realtimeStatus === "CONNECTING"
                  ? "Connecting..."
                  : "Sync unavailable"}
            </div>
          </div>

          {error && (
            <div className="alert alert-error mb-5" role="alert">
              <span>{error}</span>
              <button
                className="btn btn-sm btn-ghost"
                onClick={refresh}
                disabled={busy}
              >
                Refresh
              </button>
            </div>
          )}

          {loading && <WorkspaceSkeleton />}

          {view === "dashboard" && !loading && (
            <>
              {/* Main task streak */}
              <section className="rounded-3xl bg-[#FDE68A] p-6 mb-6 shadow-sm text-[#4C3B1F]">

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white/50 flex items-center justify-center">
                    <Flame size={38} className="text-[#B77920]" />
                  </div>

                  <div>
                    <p className="text-xs font-bold opacity-60">
                      YOUR MOMENTUM
                    </p>

                    <h3 className="text-2xl md:text-3xl font-bold">
                      {streak}-task streak!
                    </h3>

                    <p className="text-sm mt-1 opacity-70">
                      {streak >= goal
                        ? "Daily goal achieved!"
                        : "Keep up the momentum!"}
                    </p>
                  </div>
                </div>

                <div className="h-3 rounded-full bg-white/50 mt-5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#A78BFA] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="mt-2 text-sm font-semibold">
                  {streak} / {goal} daily tasks
                </p>

              </section>

              <StreakSummary
                dailyStreak={dailyStreak}
                longestStreak={longestStreak}
                week={week}
              />

              {/* Statistics */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-8">
                {[
                  ["Total tasks", tasks.length, ListTodo],
                  ["Completed", completed, CircleCheck],
                  ["Pending", pending, Clock],
                  ["Overdue", overdue, CalendarDays],
                ].map(([label, value, Icon]) => (
                  <div
                    key={label}
                    className="rounded-2xl bg-base-100 p-4 shadow-sm"
                  >
                    <Icon size={21} className="text-[#8B5CF6] mb-3" />
                    <p className="text-sm opacity-60">{label}</p>
                    <p className="text-3xl font-bold mt-1">{value}</p>
                  </div>
                ))}
              </div>

              {/* Subject folders */}
              <section className="mb-8">

                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-xl">My subjects</h3>

                  <button
                    className="btn btn-sm btn-primary btn-3d"
                    onClick={() => openFolder()}
                    disabled={busy || loading}
                  >
                    <Plus size={17} /> New folder
                  </button>
                </div>

                <div className="taskbloom-folders grid grid-cols-2 xl:grid-cols-4 gap-3">

                  {subjects.map(subject => {
                    const folderTasks = tasks.filter(
                      task => task.subject_id === subject.id
                    );

                    const done = folderTasks.filter(
                      task => task.completed
                    ).length;

                    const colour = colours[subject.colour] || colours.lavender;

                    return (
                      <article
                        key={subject.id}
                        className="rounded-2xl p-4 shadow-sm text-[#29253D]"
                        style={{ backgroundColor: colour.bg }}
                      >

                        <div className="flex items-center justify-between gap-1 mb-4">
                          <Folder
                            size={32}
                            fill={colour.accent}
                            color={colour.accent}
                          />

                          <div className="flex items-center">
                            <button
                              className="btn btn-ghost btn-xs"
                              onClick={() => openFolder(subject)}
                              disabled={busy}
                              aria-label={`Rename ${subject.name}`}
                            >
                              <Pencil size={14} />
                            </button>

                            <button
                              className="btn btn-ghost btn-xs"
                              disabled={busy}
                              onClick={() => setConfirmation({
                                id: subject.id,
                                type: "folder",
                                name: subject.name,
                              })}
                              aria-label={`Delete ${subject.name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <button
                          className="text-left w-full"
                          onClick={() => navigate(subject.id)}
                        >
                          <p className="font-bold break-words">
                            {subject.name}
                          </p>

                          <p className="text-xs opacity-60 mt-2">
                            {done} of {folderTasks.length} completed
                          </p>

                          <div className="h-2 rounded-full bg-white/70 mt-3 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                backgroundColor: colour.accent,
                                width: `${folderTasks.length
                                  ? done / folderTasks.length * 100
                                  : 0}%`,
                              }}
                            />
                          </div>
                        </button>

                      </article>
                    );
                  })}

                  <button
                    onClick={() => openFolder()}
                    disabled={busy || loading}
                    className="min-h-36 rounded-2xl border-2 border-dashed border-primary bg-base-100 flex flex-col justify-center items-center gap-2"
                  >
                    <FolderPlus size={32} className="text-[#A78BFA]" />
                    <span className="text-sm font-semibold">
                      New folder
                    </span>
                  </button>

                </div>
              </section>
            </>
          )}

          {selectedFolder && (
            <div className="flex gap-2 mb-5">
              <button
                className="btn btn-sm"
                onClick={() => openFolder(selectedFolder)}
                disabled={busy}
              >
                <Pencil size={16} /> Edit folder
              </button>

              <button
                className="btn btn-sm btn-ghost text-error"
                disabled={busy}
                onClick={() => setConfirmation({
                  id: selectedFolder.id,
                  type: "folder",
                  name: selectedFolder.name,
                })}
              >
                <Trash2 size={16} /> Delete folder
              </button>
            </div>
          )}

          {view === "calendar" && !loading && (
            <Suspense fallback={<WorkspaceSkeleton />}>
            <TaskCalendar
              tasks={tasks}
              today={today}
              busy={busy}
              onEdit={openTask}
              onAdd={(date) => {
                openTask();
                setTaskForm(old => ({
                  ...old,
                  due_date: date,
                }));
              }}
            />
            </Suspense>
          )}

          {view === "settings" && (
            <Suspense fallback={<WorkspaceSkeleton />}>
            <WorkspaceSettings
              key={user.id}
              user={user}
              preferences={{
                ...preferences,
                theme: previewTheme ?? preferences.theme,
              }}
              onPreviewTheme={setPreviewTheme}
              onSaved={(metadata) => {
                if (metadata?.theme) {
                  setPreviewTheme(metadata.theme);
                }
              }}
            />
            </Suspense>
          )}

          {/* Task list */}
          {!loading && !["calendar", "settings"].includes(view) && (
          <section className="bg-base-100 rounded-3xl p-4 md:p-6 shadow-sm">

            <div className="flex items-center justify-between gap-2 mb-5">
              <h3 className="text-xl font-bold">
                {view === "dashboard" ? "My tasks" : pageTitle}
              </h3>

              <button
                className="btn btn-primary btn-3d"
                disabled={busy || loading}
                onClick={() => openTask()}
              >
                <Plus size={19} />
                Add task
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-5">
              <label className="input w-full">
                <Search size={18} className="opacity-40" />
                <input
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Search tasks..."
                />
              </label>

              <select
                className="select w-full sm:w-36"
                value={filter}
                onChange={event => setFilter(event.target.value)}
                aria-label="Filter tasks"
              >
                <option value="all">All tasks</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {!loading && !error && visibleTasks.length === 0 && (
              <div className="py-12 text-center">
                <ListTodo size={42} className="mx-auto text-[#A78BFA] mb-4" />
                <p className="font-bold">No tasks found</p>
                <p className="text-sm opacity-50 mt-2">
                  Add a task to get started.
                </p>
              </div>
            )}

            <div className="space-y-3">
              {visibleTasks.map(task => {
                const folder = subjects.find(
                  subject => subject.id === task.subject_id
                );

                return (
                  <article
                    key={task.id}
                    className="taskbloom-task-row flex items-start gap-3 p-4 rounded-xl border border-base-300 hover:bg-base-200/50"
                  >

                    <input
                      type="checkbox"
                      className="w-5 h-5 mt-1 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      style={{
                        accentColor: "#8B5CF6",
                        appearance: "auto",
                      }}
                      checked={task.completed}
                      disabled={busy || loading}
                      aria-label={`Complete ${task.title}`}
                      onChange={() => toggleTask(task)}
                    />

                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold break-words ${
                        task.completed ? "line-through opacity-50" : ""
                      }`}>
                        {task.title}
                      </p>

                      <TaskDetails task={task} today={today} />

                      {folder && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 mt-2 text-xs rounded-md text-[#59409A]"
                          style={{
                            backgroundColor: colours[folder.colour]?.bg || "#EDE9FE",
                          }}
                        >
                          <Folder size={13} />
                          {folder.name}
                        </span>
                      )}
                    </div>

                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => openTask(task)}
                      disabled={busy}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      className="btn btn-ghost btn-sm text-error"
                      disabled={busy}
                      onClick={() => setConfirmation({
                        type: "task",
                        id: task.id,
                        name: task.title,
                      })}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 size={17} />
                    </button>

                  </article>
                );
              })}
            </div>
          </section>
          )}

          <footer className="py-8 text-center text-xs opacity-40">
            TaskBloom. Grow at your own pace.
          </footer>

        </div>
      </main>

      <TaskToast
        toast={toast}
        onDismiss={setToast}
      />

      {/* Task modal */}
      {taskModal && (
        <AccessibleModal
          label="Task form"
          busy={busy}
          onDismiss={() => setTaskModal(false)}
        >

            <h3 className="font-bold text-xl mb-5">
              {taskId ? "Edit task" : "Add new task"}
            </h3>

            <form onSubmit={saveTask} className="space-y-4">

              <label className="block">
                <span className="text-sm font-semibold">
                  Task title *
                </span>

                <input
                  className="input w-full mt-2"
                  value={taskForm.title}
                  onChange={event => setTaskForm(old => ({
                    ...old, title: event.target.value,
                  }))}
                  placeholder="What do you need to do?"
                  maxLength={100}
                  required
                  disabled={busy}
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold">
                  Description (optional)
                </span>

                <textarea
                  className="textarea w-full mt-2"
                  rows={3}
                  maxLength={1000}
                  value={taskForm.description}
                  onChange={event => setTaskForm(old => ({
                    ...old, description: event.target.value,
                  }))}
                  placeholder="Add some details..."
                  disabled={busy}
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold">
                  Due date (optional)
                </span>

                <input
                  type="date"
                  className="input w-full mt-2"
                  value={taskForm.due_date}
                  onChange={event => setTaskForm(old => ({
                    ...old, due_date: event.target.value,
                  }))}
                  disabled={busy}
                />
              </label>

              {taskForm.due_date && (
                <button
                  type="button"
                  className="text-xs text-[#8B5CF6]"
                  disabled={busy}
                  onClick={() => setTaskForm(old => ({
                    ...old, due_date: "",
                  }))}
                >
                  Remove deadline
                </button>
              )}

              <label className="block">
                <span className="text-sm font-semibold">
                  Subject folder (optional)
                </span>

                <select
                  className="select w-full mt-2"
                  value={taskForm.subject_id}
                  onChange={event => setTaskForm(old => ({
                    ...old, subject_id: event.target.value,
                  }))}
                  disabled={busy}
                >
                  <option value="">No folder</option>

                  {subjects.map(subject => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>

              {error && (
                <div className="alert alert-error text-sm">{error}</div>
              )}

              <div className="modal-action">
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => setTaskModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary btn-3d"
                  disabled={busy || !taskForm.title.trim()}
                >
                  {busy
                    ? "Saving..."
                    : taskId ? "Save changes" : "Add task"}
                </button>
              </div>

            </form>
        </AccessibleModal>
      )}

      {/* Subject folder modal */}
      {folderModal && (
        <AccessibleModal
          label="Folder form"
          busy={busy}
          onDismiss={() => setFolderModal(false)}
        >

            <div className="flex items-center gap-3 mb-5">
              <FolderPlus size={28} className="text-[#A78BFA]" />
              <h3 className="font-bold text-xl">
                {folderId ? "Edit folder" : "New subject folder"}
              </h3>
            </div>

            <form onSubmit={saveFolder}>

              <label className="block">
                <span className="text-sm font-semibold">
                  Folder name
                </span>

                <input
                  className="input w-full mt-2"
                  placeholder="e.g. SSE3308 Web Development"
                  value={folderName}
                  onChange={event => setFolderName(event.target.value)}
                  maxLength={100}
                  required
                  disabled={busy}
                />
              </label>

              <p className="text-sm font-semibold mt-5 mb-3">
                Folder colour
              </p>

              <div className="flex flex-wrap gap-3">

                {Object.entries(colours).map(([key, colour]) => (
                  <button
                    key={key}
                    type="button"
                    title={colour.name}
                    aria-label={colour.name}
                    aria-pressed={folderColour === key}
                    onClick={() => setFolderColour(key)}
                    disabled={busy}
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      folderColour === key
                        ? "ring-2 ring-offset-2 ring-[#8B5CF6]"
                        : ""
                    }`}
                    style={{ backgroundColor: colour.bg }}
                  >
                    <Folder size={24} color={colour.accent} />
                  </button>
                ))}

              </div>

              {error && (
                <div className="alert alert-error text-sm mt-4">
                  {error}
                </div>
              )}

              <div className="modal-action">
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => setFolderModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary btn-3d"
                  disabled={busy || !folderName.trim()}
                >
                  {busy
                    ? "Saving..."
                    : folderId ? "Save changes" : "Create folder"}
                </button>
              </div>

            </form>
        </AccessibleModal>
      )}

      {/* Delete confirmation modal */}
      {confirmation && (
        <AccessibleModal
          label="Confirm deletion"
          busy={busy}
          onDismiss={() => setConfirmation(null)}
        >

            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center mb-4">
              <Trash2 />
            </div>

            <h3 className="font-bold text-xl">
              Delete {confirmation.type}?
            </h3>

            <p className="py-3 text-sm break-words">
              Are you sure you want to delete "{confirmation.name}"?
            </p>

            {confirmation.type === "folder" && (
              <div className="alert text-sm">
                Your tasks will be kept and moved to No folder.
              </div>
            )}

            {error && (
              <div className="alert alert-error mt-3 text-sm">
                {error}
              </div>
            )}

            <div className="modal-action">

              <button
                className="btn"
                disabled={busy}
                onClick={() => setConfirmation(null)}
              >
                Cancel
              </button>

              <button
                className="btn btn-error"
                disabled={busy}
                onClick={confirmDelete}
              >
                {busy ? "Deleting..." : "Delete"}
              </button>

            </div>
        </AccessibleModal>
      )}

    </div>
  );
}
