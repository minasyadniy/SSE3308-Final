
import { useState, useEffect } from "react";

// Convert a timestamp into a Malaysian calendar date.
function getDateKey(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const date = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${date.year}-${date.month}-${date.day}`;
}

// Move forward or backward by calendar days.
function shiftDay(day, amount) {
  const date = new Date(`${day}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + amount);

  return date.toISOString().slice(0, 10);
}

export default function useStreaks(tasks, history) {
  const [today, setToday] = useState(() => getDateKey());

  // =====================================
  // AUTOMATIC DAILY RESET
  // =====================================

  useEffect(() => {
    function updateDate() {
      setToday(getDateKey());
    }

    const timer = setInterval(updateDate, 15000);

    window.addEventListener("focus", updateDate);

    document.addEventListener(
      "visibilitychange",
      updateDate
    );

    return () => {
      clearInterval(timer);

      window.removeEventListener("focus", updateDate);

      document.removeEventListener(
        "visibilitychange",
        updateDate
      );
    };
  }, []);

  // =====================================
  // CURRENT TASK STREAK
  // =====================================

  const streak = tasks.filter(
    (task) =>
      task.completed &&
      task.completed_at &&
      getDateKey(task.completed_at) === today
  ).length;

  // =====================================
  // UNIQUE ACTIVE DAYS
  // =====================================

  const activeDays = new Set(
    history
      .map((event) => getDateKey(event.completed_at))
      .filter((day) => day <= today)
  );

  // =====================================
  // CURRENT DAILY STREAK
  // =====================================

  let dailyStreak = 0;

  let currentDay = activeDays.has(today)
    ? today
    : shiftDay(today, -1);

  while (activeDays.has(currentDay)) {
    dailyStreak += 1;
    currentDay = shiftDay(currentDay, -1);
  }

  // =====================================
  // LONGEST DAILY STREAK
  // =====================================

  const sortedDays = [...activeDays].sort();

  let longestStreak = 0;
  let consecutiveDays = 0;
  let previousDay = null;

  for (const day of sortedDays) {
    if (
      previousDay &&
      shiftDay(previousDay, 1) === day
    ) {
      consecutiveDays += 1;
    } else {
      consecutiveDays = 1;
    }

    longestStreak = Math.max(
      longestStreak,
      consecutiveDays
    );

    previousDay = day;
  }

  // =====================================
  // LAST SEVEN DAYS OF ACTIVITY
  // =====================================

  const week = Array.from(
    { length: 7 },
    (_, index) => {
      const date = shiftDay(today, index - 6);

      const label = new Intl.DateTimeFormat("en-MY", {
        weekday: "short",
        timeZone: "UTC",
      }).format(new Date(`${date}T00:00:00Z`));

      return {
        date,
        label,
        active: activeDays.has(date),
        isToday: date === today,
      };
    }
  );

  return {
    today,
    streak,
    dailyStreak,
    longestStreak,
    week,
  };
}
