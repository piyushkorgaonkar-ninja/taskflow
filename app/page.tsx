
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

type Task = {
  id: number;
  title: string;
  category: string;
  priority: string;
  status: string;
  due_date: string | null;
};

type User = {
  id: number;
  name: string;
  email: string;
};

type Page = "dashboard" | "tasks" | "calendar" | "settings";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const router = useRouter();

  const [taskList, setTaskList] = useState<Task[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");

  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [activePage, setActivePage] = useState<Page>("dashboard");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Personal");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  // Check login information
  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!savedToken || !savedUser) {
      router.replace("/login");
      setAuthLoading(false);
      return;
    }

    try {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.replace("/login");
    }

    setAuthLoading(false);
    setToday(new Date());
  }, [router]);

  // Fetch tasks from PostgreSQL
  useEffect(() => {
    if (!token) return;

    async function fetchTasks() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/tasks`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.status === 401) {
          handleLogout();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch tasks");
        }

        setTaskList(data.tasks || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to connect to backend"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchTasks();
  }, [token]);

  // Common API headers
  function getHeaders() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);

    router.replace("/login");
  }

  const currentMonth =
    today?.toLocaleString("default", { month: "long" }) ?? "";

  const currentYear = today?.getFullYear() ?? 0;

  const firstDay = today
    ? new Date(currentYear, today.getMonth(), 1).getDay()
    : 0;

  const daysInMonth = today
    ? new Date(currentYear, today.getMonth() + 1, 0).getDate()
    : 0;

  // Task statistics
  const totalTasks = taskList.length;

  const pendingTasks = taskList.filter(
    (task) => task.status === "Pending"
  ).length;

  const completedTasks = taskList.filter(
    (task) => task.status === "Completed"
  ).length;

  const progressPercentage =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

  // Search and filter
  const filteredTasks = taskList.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Priority styles
  const priorityStyle: Record<string, string> = {
    High: "bg-rose-50 text-rose-600 ring-1 ring-rose-200",
    Medium: "bg-amber-50 text-amber-600 ring-1 ring-amber-200",
    Low: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200",
  };

  // Status styles
  const statusStyle: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-700",
    "In Progress": "bg-indigo-50 text-indigo-700",
    Completed: "bg-emerald-50 text-emerald-700",
  };

  // Reset form
  function handleCancel() {
    setTitle("");
    setCategory("Personal");
    setPriority("Medium");
    setDueDate("");
    setEditingId(null);
    setShowForm(false);
  }

  // Add task
  async function handleAddTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!title.trim()) return;

    try {
      setError("");

      const response = await fetch(`${API_URL}/api/tasks`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          title: title.trim(),
          category,
          priority,
          status: "Pending",
          due_date: dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create task");
      }

      setTaskList((previous) => [data.task, ...previous]);
      handleCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create task");
    }
  }

  // Update task
  async function handleUpdateTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!title.trim() || editingId === null) return;

    try {
      setError("");

      const response = await fetch(`${API_URL}/api/tasks/${editingId}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          title: title.trim(),
          category,
          priority,
          due_date: dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update task");
      }

      setTaskList((previous) =>
        previous.map((task) =>
          task.id === editingId ? data.task : task
        )
      );

      handleCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task");
    }
  }

  // Delete task
  async function handleDeleteTask(id: number) {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete task");
      }

      setTaskList((previous) =>
        previous.filter((task) => task.id !== id)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete task");
    }
  }

  // Change task status
  async function handleStatusChange(id: number, newStatus: string) {
    const oldTasks = taskList;

    setTaskList((previous) =>
      previous.map((task) =>
        task.id === id ? { ...task, status: newStatus } : task
      )
    );

    try {
      const response = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      setTaskList((previous) =>
        previous.map((task) =>
          task.id === id ? data.task : task
        )
      );
    } catch (err) {
      setTaskList(oldTasks);
      setError(err instanceof Error ? err.message : "Unable to update status");
    }
  }

  // Edit task
  function handleEditTask(task: Task) {
    setTitle(task.title);
    setCategory(task.category || "Personal");
    setPriority(task.priority);
    setDueDate(task.due_date ? task.due_date.slice(0, 10) : "");
    setEditingId(task.id);
    setShowForm(true);
  }

  // Clear completed tasks
  async function handleClearCompleted() {
    if (completedTasks === 0) return;

    if (!window.confirm("Delete all completed tasks?")) return;

    try {
      setError("");

      const completed = taskList.filter(
        (task) => task.status === "Completed"
      );

      const results = await Promise.all(
        completed.map((task) =>
          fetch(`${API_URL}/api/tasks/${task.id}`, {
            method: "DELETE",
            headers: getHeaders(),
          })
        )
      );

      const failed = results.find((response) => !response.ok);

      if (failed) {
        throw new Error("Some tasks could not be deleted. Please refresh.");
      }

      setTaskList((previous) =>
        previous.filter((task) => task.status !== "Completed")
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to clear tasks");
    }
  }

  // Navigation
  function navigate(page: Page) {
    handleCancel();
    setActivePage(page);
  }

  const navItems: {
    id: Page;
    icon: string;
    label: string;
  }[] = [
    { id: "dashboard", icon: "▦", label: "Dashboard" },
    { id: "tasks", icon: "☑", label: "My Tasks" },
    { id: "calendar", icon: "▣", label: "Calendar" },
    { id: "settings", icon: "⚙", label: "Settings" },
  ];

  const pageTitles: Record<Page, string> = {
    dashboard: "Dashboard",
    tasks: "My Tasks",
    calendar: "Calendar",
    settings: "Settings",
  };

  // Authentication loading screen
  if (authLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f6fb]">
        <p className="font-medium text-slate-500">Loading TaskFlow...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f6fb] text-slate-800 md:flex">

      {/* Sidebar */}
      <aside className="flex w-full flex-col bg-[#171b35] px-6 py-7 text-white md:min-h-screen md:w-64 md:shrink-0">

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-xl font-bold">
            T
          </div>

          <h1 className="text-2xl font-bold tracking-tight">
            TaskFlow<span className="text-indigo-400">.</span>
          </h1>
        </div>

        <p className="mb-3 mt-12 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        <nav className="space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-medium transition ${
                activePage === item.id
                  ? "bg-indigo-500 text-white shadow-lg shadow-indigo-950/30"
                  : "text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Productivity Card */}
        <div className="mt-8 rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/20 to-purple-500/10 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-white">Productivity</p>
            <span className="text-xl">✦</span>
          </div>

          <div className="mt-5 flex items-end justify-between">
            <span className="text-3xl font-bold text-white">
              {progressPercentage}%
            </span>

            <span className="text-xs text-indigo-200">
              Tasks completed
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-indigo-400 transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-300">
            {progressPercentage === 100
              ? "Amazing! All your tasks are completed."
              : "Keep going! Every completed task brings you closer to your goals."}
          </p>
        </div>

        {/* User Profile */}
        <div className="relative mt-auto border-t border-white/10 pt-5">

          {isProfileOpen && (
            <div className="absolute bottom-full left-0 mb-3 w-full rounded-xl border border-white/10 bg-[#222744] p-3 shadow-xl">

              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account
              </p>

              <div className="rounded-lg px-3 py-3">
                <p className="text-sm font-semibold text-white">
                  {user.name}
                </p>

                <p className="mt-1 break-all text-xs text-slate-400">
                  {user.email}
                </p>
              </div>

              <div className="my-2 border-t border-white/10" />

              <button
                onClick={() => {
                  navigate("settings");
                  setIsProfileOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Account Settings
              </button>

              <button
                onClick={handleLogout}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-rose-300 transition hover:bg-white/10"
              >
                Logout
              </button>

            </div>
          )}

          <button
            type="button"
            aria-expanded={isProfileOpen}
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-400 font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user.name}
              </p>

              <p className="text-xs text-slate-400">
                Personal Workspace
              </p>
            </div>

            <span className="text-slate-400">
              {isProfileOpen ? "⌄" : "⌃"}
            </span>
          </button>

        </div>
      </aside>

      {/* Main Content */}
      <section className="min-w-0 flex-1 px-5 py-8 md:px-10">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              WORKSPACE / {activePage.toUpperCase()}
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {pageTitles[activePage]}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {activePage === "dashboard" &&
                `Welcome back, ${user.name}! Here's what's happening with your tasks.`}

              {activePage === "tasks" &&
                "View, manage and organise all your tasks."}

              {activePage === "calendar" &&
                "Take a look at the current month."}

              {activePage === "settings" &&
                "Manage your TaskFlow workspace."}
            </p>
          </div>

          {(activePage === "dashboard" || activePage === "tasks") && (
            <button
              onClick={() => {
                handleCancel();
                setShowForm(true);
              }}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700"
            >
              + Create New Task
            </button>
          )}
        </header>

        {/* Error Message */}
        {error && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-600">
            <span>{error}</span>
            <button onClick={() => setError("")} className="font-semibold">
              Dismiss
            </button>
          </div>
        )}

        {/* Dashboard Statistics */}
        {activePage === "dashboard" && (
          <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-sm font-medium text-slate-500">Total Tasks</p>
              <h3 className="mt-5 text-4xl font-bold text-slate-900">
                {totalTasks}
              </h3>
              <p className="mt-2 text-xs text-slate-400">All your tasks</p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-sm font-medium text-slate-500">Pending Tasks</p>
              <h3 className="mt-5 text-4xl font-bold text-slate-900">
                {pendingTasks}
              </h3>
              <p className="mt-2 text-xs text-slate-400">
                Waiting to be completed
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-sm font-medium text-slate-500">Completed Tasks</p>
              <h3 className="mt-5 text-4xl font-bold text-slate-900">
                {completedTasks}
              </h3>
              <p className="mt-2 text-xs text-slate-400">
                Successfully completed
              </p>
            </div>

          </div>
        )}

        {/* Add / Edit Task Form */}
        {(activePage === "dashboard" || activePage === "tasks") &&
          showForm && (
            <form
              onSubmit={editingId !== null ? handleUpdateTask : handleAddTask}
              className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <h3 className="text-xl font-bold text-slate-900">
                {editingId !== null ? "Edit Task" : "Create New Task"}
              </h3>

              <p className="mb-5 mt-1 text-sm text-slate-500">
                Enter your task details below.
              </p>

              <label className="mb-2 block text-sm font-medium">
                Task Title
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What do you need to do?"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
                required
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Category
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none focus:border-indigo-400"
                  >
                    <option value="Personal">Personal</option>
                    <option value="Work">Work</option>
                    <option value="Learning">Learning</option>
                    <option value="Project">Project</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Priority
                  </label>

                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none focus:border-indigo-400"
                  >
                    <option value="Low">Low Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="High">High Priority</option>
                  </select>
                </div>

              </div>

              <label className="mb-2 mt-5 block text-sm font-medium">
                Due Date
              </label>

              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none focus:border-indigo-400 sm:w-64"
              />

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  {editingId !== null ? "Update Task" : "Save Task"}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

        {/* Task List */}
        {(activePage === "dashboard" || activePage === "tasks") && (
          <div className="mt-9 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-7">

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {activePage === "dashboard" ? "Recent Tasks" : "All My Tasks"}
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  Manage and track your daily activities.
                </p>
              </div>

              <span className="rounded-full bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600">
                {filteredTasks.length} Tasks
              </span>
            </div>

            {/* Search and Filter */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                placeholder="Search your tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-400"
              >
                <option value="All">All Tasks</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {/* Task Items */}
            <div className="mt-6 divide-y divide-slate-100">

              {loading && taskList.length === 0 && (
                <p className="py-10 text-center text-sm text-slate-400">
                  Loading your tasks...
                </p>
              )}

              {!loading && filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-4 py-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <h4 className="break-words font-semibold text-slate-800">
                      {task.title}
                    </h4>

                    <p className="mt-2 text-xs text-slate-400">
                      {task.category}
                      {task.due_date && (
                        <> · Due: {new Date(task.due_date.slice(0, 10) + "T00:00:00").toLocaleDateString("en-IN")}</>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        priorityStyle[task.priority] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {task.priority}
                    </span>

                    <select
                      value={task.status}
                      onChange={(e) =>
                        handleStatusChange(task.id, e.target.value)
                      }
                      className={`max-w-36 rounded-full border-0 px-3 py-2 text-xs font-semibold outline-none ${
                        statusStyle[task.status] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>

                    <button
                      onClick={() => handleEditTask(task)}
                      className="rounded-lg px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {!loading && filteredTasks.length === 0 && (
                <div className="py-12 text-center">
                  <div className="text-4xl">📋</div>

                  <p className="mt-3 font-semibold text-slate-700">
                    No tasks found
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    Create a new task or change your search or filter.
                  </p>
                </div>
              )}

            </div>
          </div>
        )}

        {/* Calendar */}
        {activePage === "calendar" && today && (
          <div className="mt-9 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm md:p-8">

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-slate-900">
                  {currentMonth} {currentYear}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Today's date is{" "}
                  {today.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>

              <span className="rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600">
                Current Month
              </span>
            </div>

            <div className="mt-8 grid grid-cols-7 gap-2 text-center">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div
                    key={day}
                    className="py-3 text-xs font-semibold text-slate-400"
                  >
                    {day}
                  </div>
                )
              )}

              {Array.from({ length: firstDay }, (_, index) => (
                <div key={`empty-${index}`} />
              ))}

              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const isToday = day === today.getDate();

                return (
                  <div
                    key={day}
                    className={`flex aspect-square items-center justify-center rounded-xl text-sm font-medium transition ${
                      isToday
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                        : "bg-slate-50 text-slate-700 hover:bg-indigo-50"
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>

            <div className="mt-8 rounded-xl bg-indigo-50 p-4">
              <p className="font-semibold text-indigo-900">
                Tasks with due dates
              </p>

              {taskList.filter((task) => task.due_date).length === 0 ? (
                <p className="mt-1 text-sm text-indigo-700">
                  No scheduled tasks yet. Add a due date when creating a task.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {taskList
                    .filter((task) => task.due_date)
                    .map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-wrap justify-between gap-2 text-sm text-indigo-900"
                      >
                        <span>{task.title}</span>
                        <span>
                          {new Date(
                            task.due_date!.slice(0, 10) + "T00:00:00"
                          ).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activePage === "calendar" && !today && (
          <div className="mt-9 rounded-2xl bg-white p-8 text-center shadow-sm">
            Loading calendar...
          </div>
        )}

        {/* Settings */}
        {activePage === "settings" && (
          <div className="mt-9 space-y-6">

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-slate-900">
                Workspace Settings
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Your current workspace information.
              </p>

              <div className="mt-6 space-y-4">

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Workspace Name
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    TaskFlow
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Account Name
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {user.name}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Email Address
                  </p>
                  <p className="mt-1 break-all font-semibold text-slate-800">
                    {user.email}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Total Tasks
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {totalTasks} tasks
                  </p>
                </div>

              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-slate-900">
                Task Management
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Manage your existing tasks.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-800">
                    Clear completed tasks
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Permanently delete all completed tasks.
                  </p>
                </div>

                <button
                  onClick={handleClearCompleted}
                  disabled={completedTasks === 0}
                  className="rounded-xl bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Clear Completed
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-slate-900">
                Account
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Sign out of your TaskFlow account.
              </p>

              <button
                onClick={handleLogout}
                className="mt-5 rounded-xl bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
              >
                Logout
              </button>
            </div>

          </div>
        )}

        {/* Footer */}
        <footer className="py-8 text-center text-xs text-slate-400">
          TaskFlow © 2026. Stay organised, stay productive.
        </footer>

      </section>
    </main>
  );
}
