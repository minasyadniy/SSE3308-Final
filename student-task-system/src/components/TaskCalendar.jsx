import { useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  CircleCheck,
  Clock,
} from "lucide-react";

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function formatDate(value, options) {
  return new Intl.DateTimeFormat("en-MY", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export default function TaskCalendar({
  tasks,
  today,
  onEdit,
  onAdd,
  busy,
}) {
  const [month, setMonth] = useState(
    () => `${today.slice(0, 7)}-01`
  );

  const [selected, setSelected] = useState(today);

  const first = new Date(`${month}T00:00:00Z`);

  // Monday is the first day of the week.
  const offset = (first.getUTCDay() + 6) % 7;

  const dates = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(first);

    date.setUTCDate(
      date.getUTCDate() + index - offset
    );

    return dateKey(date);
  });

  const taskMap = new Map();

  for (const task of tasks) {
    if (!task.due_date) continue;

    if (!taskMap.has(task.due_date)) {
      taskMap.set(task.due_date, []);
    }

    taskMap.get(task.due_date).push(task);
  }

  const selectedTasks = taskMap.get(selected) || [];

  const upcoming = tasks
    .filter(task =>
      !task.completed &&
      task.due_date &&
      task.due_date >= today
    )
    .sort((a, b) =>
      a.due_date.localeCompare(b.due_date)
    )
    .slice(0, 5);

  function moveMonth(amount) {
    const date = new Date(`${month}T00:00:00Z`);

    date.setUTCMonth(
      date.getUTCMonth() + amount
    );

    const next = dateKey(date);

    setMonth(next);
    setSelected(next);
  }

  function selectDate(day) {
    setSelected(day);
    setMonth(`${day.slice(0, 7)}-01`);
  }

  return (
    <div className="space-y-6">

      <section className="rounded-3xl bg-base-100 p-4 md:p-6 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary/30 flex items-center justify-center">
              <CalendarDays size={24} />
            </div>

            <div>
              <h3 className="text-lg md:text-xl font-bold">
                {formatDate(month, {
                  month: "long",
                  year: "numeric",
                })}
              </h3>

              <p className="text-xs opacity-50">
                Plan your academic schedule
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">

            <button
              className="btn btn-ghost btn-sm btn-square"
              onClick={() => moveMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              className="btn btn-sm"
              onClick={() => selectDate(today)}
            >
              Today
            </button>

            <button
              className="btn btn-ghost btn-sm btn-square"
              onClick={() => moveMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={20} />
            </button>

          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 md:gap-2">

          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            .map(day => (
              <div
                key={day}
                className="text-center text-xs font-semibold opacity-50 py-2"
              >
                {day}
              </div>
            ))}

          {dates.map(day => {
            const dayTasks = taskMap.get(day) || [];

            const active = selected === day;

            const sameMonth =
              day.slice(0, 7) === month.slice(0, 7);

            const overdue = dayTasks.some(
              task => !task.completed && day < today
            );

            return (
              <button
                key={day}
                type="button"
                onClick={() => selectDate(day)}
                aria-pressed={active}
                aria-label={`${day}, ${dayTasks.length} tasks`}
                className={`
                  min-w-0 min-h-14 md:min-h-20
                  rounded-xl p-1 md:p-2
                  flex flex-col items-center gap-1
                  transition-colors
                  ${active
                    ? "bg-primary text-primary-content"
                    : "bg-base-200 hover:bg-primary/20"}
                  ${!sameMonth && !active ? "opacity-40" : ""}
                  ${day === today ? "ring-2 ring-[#A78BFA]" : ""}
                `}
              >
                <span className="text-sm font-semibold">
                  {Number(day.slice(8, 10))}
                </span>

                {dayTasks.length > 0 && (
                  <>
                    <span className={`w-2 h-2 rounded-full ${
                      overdue
                        ? "bg-red-500"
                        : "bg-[#D4B34E]"
                    }`} />

                    <span className="text-[10px] hidden sm:block">
                      {dayTasks.length} {
                        dayTasks.length === 1 ? "task" : "tasks"
                      }
                    </span>
                  </>
                )}
              </button>
            );
          })}

        </div>

        <div className="flex flex-wrap gap-4 text-xs opacity-70 mt-5">

          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#D4B34E]" />
            Scheduled task
          </span>

          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            Overdue task
          </span>

        </div>

      </section>

      {/* Selected date */}

      <section className="rounded-3xl bg-base-100 p-5 shadow-sm">

        <div className="flex items-center justify-between gap-3 mb-5">

          <div>
            <h3 className="font-bold text-lg">
              {formatDate(selected, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>

            <p className="text-xs opacity-50 mt-1">
              {selectedTasks.length} scheduled tasks
            </p>
          </div>

          <button
            className="btn btn-primary btn-sm btn-3d"
            disabled={busy}
            onClick={() => onAdd(selected)}
          >
            <Plus size={17} />
            Add task
          </button>

        </div>

        {!selectedTasks.length && (
          <div className="text-center py-8">
            <CalendarDays
              size={36}
              className="mx-auto text-[#A78BFA] mb-3"
            />

            <p className="text-sm opacity-60">
              No deadlines on this day.
            </p>
          </div>
        )}

        <div className="space-y-3">

          {selectedTasks.map(task => (
            <div
              key={task.id}
              className="flex items-center gap-3 rounded-xl bg-base-200 p-3"
            >

              {task.completed
                ? <CircleCheck
                    className="text-success shrink-0"
                    size={21}
                  />
                : <Clock
                    className="text-[#A78BFA] shrink-0"
                    size={21}
                  />}

              <div className="flex-1 min-w-0">
                <p className={`font-semibold text-sm break-words ${
                  task.completed
                    ? "line-through opacity-50"
                    : ""
                }`}>
                  {task.title}
                </p>

                {task.description && (
                  <p className="text-xs opacity-50 mt-1 break-words">
                    {task.description}
                  </p>
                )}
              </div>

              <button
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.title}`}
              >
                <Pencil size={16} />
              </button>

            </div>
          ))}

        </div>

      </section>

      {/* Upcoming deadlines */}

      <section className="rounded-3xl bg-base-100 p-5 shadow-sm">

        <h3 className="font-bold text-lg mb-4">
          Upcoming deadlines
        </h3>

        {!upcoming.length && (
          <p className="text-sm opacity-50">
            No upcoming deadlines. You're all caught up!
          </p>
        )}

        <div className="space-y-3">

          {upcoming.map(task => (
            <button
              key={task.id}
              onClick={() => selectDate(task.due_date)}
              className="flex items-center gap-3 w-full rounded-xl bg-base-200 p-3 text-left"
            >
              <CalendarDays
                size={18}
                className="text-[#A78BFA] shrink-0"
              />

              <span className="flex-1 min-w-0 truncate text-sm font-semibold">
                {task.title}
              </span>

              <span className="text-xs opacity-60 shrink-0">
                {formatDate(task.due_date, {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </button>
          ))}

        </div>

      </section>

    </div>
  );
}
