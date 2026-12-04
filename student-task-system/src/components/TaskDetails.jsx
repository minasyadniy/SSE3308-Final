
import { CalendarDays } from "lucide-react";

export default function TaskDetails({ task, today }) {
  const dueDate = task.due_date;

  let label = "";

  let deadlineStyle =
    "bg-base-200 text-base-content/70";

  if (dueDate) {
    const formattedDate = new Intl.DateTimeFormat(
      "en-MY",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }
    ).format(
      new Date(`${dueDate}T00:00:00Z`)
    );

    const tomorrowDate =
      new Date(`${today}T00:00:00Z`);

    tomorrowDate.setUTCDate(
      tomorrowDate.getUTCDate() + 1
    );

    const tomorrow = tomorrowDate
      .toISOString()
      .slice(0, 10);

    if (task.completed) {
      label = "Completed";
      deadlineStyle = "bg-green-100 text-green-700";
    } else if (dueDate < today) {
      label = "Overdue";
      deadlineStyle =
        "bg-red-100 text-red-700";
    } else if (dueDate === today) {
      label = "Due today";
      deadlineStyle =
        "bg-amber-100 text-amber-800";
    } else if (dueDate === tomorrow) {
      label = "Due tomorrow";
      deadlineStyle =
        "bg-[#EDE9FE] text-[#6D4CC3]";
    } else {
      label = `Due ${formattedDate}`;
    }
  }

  if (!task.description && !dueDate) {
    return null;
  }

  return (
    <span className="block mt-1 space-y-2">

      {task.description && (
        <span className="block text-xs font-normal opacity-60 whitespace-pre-wrap break-words">
          {task.description}
        </span>
      )}

      {dueDate && (
        <span
          title={dueDate}
          className={`
            inline-flex items-center gap-1
            rounded-md px-2 py-1
            text-xs font-semibold
            ${deadlineStyle}
          `}
        >
          <CalendarDays size={13} />
          {label}
        </span>
      )}

    </span>
  );
}
