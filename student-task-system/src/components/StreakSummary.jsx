
import {
  CalendarCheck,
  Trophy,
  Check,
  Minus,
  Sparkles,
} from "lucide-react";

export default function StreakSummary({
  dailyStreak,
  longestStreak,
  week,
}) {
  const activeCount = week.filter(
    (day) => day.active
  ).length;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">

      {/* Daily streak and personal best */}

      <div className="grid grid-cols-2 gap-4">

        {/* Daily streak card */}

        <div className="rounded-2xl bg-[#EDE9FE] p-5 shadow-sm">

          <div className="w-11 h-11 rounded-xl bg-white/70 flex items-center justify-center mb-4">
            <CalendarCheck
              size={24}
              className="text-[#7C3AED]"
            />
          </div>

          <p className="text-sm font-semibold text-[#6D4CC3]">
            Daily streak
          </p>

          <h3 className="text-3xl font-bold text-[#39265F] mt-1">
            {dailyStreak}
            <span className="text-lg ml-1">
              {dailyStreak === 1 ? "day" : "days"}
            </span>
          </h3>

          <p className="text-xs text-[#817798] mt-2">
            {dailyStreak > 0
              ? "Keep showing up!"
              : "Start your streak today."}
          </p>

        </div>

        {/* Longest streak card */}

        <div className="rounded-2xl bg-[#FFF5D0] p-5 shadow-sm">

          <div className="w-11 h-11 rounded-xl bg-white/70 flex items-center justify-center mb-4">
            <Trophy
              size={24}
              className="text-[#B77920]"
            />
          </div>

          <p className="text-sm font-semibold text-[#81692D]">
            Personal best
          </p>

          <h3 className="text-3xl font-bold text-[#4C3B1F] mt-1">
            {longestStreak}
            <span className="text-lg ml-1">
              {longestStreak === 1 ? "day" : "days"}
            </span>
          </h3>

          <p className="text-xs text-[#81692D] mt-2">
            Your longest streak.
          </p>

        </div>

      </div>

      {/* Weekly activity card */}

      <div className="rounded-2xl bg-base-100 p-5 shadow-sm border border-base-300">

        <div className="flex items-center justify-between mb-4">

          <div>
            <h3 className="font-bold text-lg">
              Weekly activity
            </h3>

            <p className="text-xs opacity-50">
              Small steps, big progress.
            </p>
          </div>

          <Sparkles
            size={22}
            className="text-[#9C7AD7]"
          />

        </div>

        <div className="grid grid-cols-7 gap-2">

          {week.map((day) => (
            <div
              key={day.date}
              className="flex flex-col items-center gap-2"
            >

              <span className="text-xs opacity-60">
                {day.label}
              </span>

              <div
                title={`${day.date}: ${
                  day.active ? "Active" : "No activity"
                }`}
                aria-label={`${day.date}: ${
                  day.active ? "Active" : "No activity"
                }`}
                className={`
                  w-full aspect-square max-w-12
                  rounded-xl flex items-center justify-center
                  ${
                    day.active
                      ? "bg-[#C4B5FD] text-[#59409A]"
                      : "bg-base-200 text-base-content/20"
                  }
                  ${
                    day.isToday
                      ? "ring-2 ring-[#8B5CF6]"
                      : ""
                  }
                `}
              >

                {day.active
                  ? <Check size={18} />
                  : <Minus size={16} />}

              </div>

            </div>
          ))}

        </div>

        <div className="flex items-center justify-between mt-4">

          <p className="text-xs font-semibold text-[#6D4CC3]">
            {activeCount} of the last 7 days active
          </p>

          <span className="text-xs opacity-50">
            Malaysia time
          </span>

        </div>

      </div>

    </section>
  );
}
