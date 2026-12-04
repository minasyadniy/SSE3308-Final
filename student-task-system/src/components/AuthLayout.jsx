
import {
  Sprout,
  Flame,
  CircleCheck,
  TrendingUp,
} from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <main className="min-h-screen bg-base-200 grid lg:grid-cols-2">

      {/* Branding panel */}
      <section className="hidden lg:flex flex-col justify-between bg-base-300 p-12 xl:p-16">

        <div className="flex items-center gap-3">
          <div className="bg-primary p-3 rounded-xl">
            <Sprout size={30} />
          </div>

          <h1 className="text-2xl font-bold">
            TaskBloom.
          </h1>
        </div>

        <div className="max-w-lg">

          <div className="badge badge-primary p-4 mb-6">
            Your personal productivity space
          </div>

          <h2 className="text-5xl font-bold leading-tight">
            Small steps.
            <br />
            Big achievements.
          </h2>

          <p className="opacity-70 mt-5 leading-relaxed">
            Organize your academic life, build productive
            habits and celebrate every accomplishment.
          </p>

          <div className="bg-secondary rounded-2xl p-6 mt-10 streak-banner">
            <div className="flex items-center gap-4">

              <div className="bg-white/50 p-4 rounded-xl">
                <Flame size={36} color="#B77920" />
              </div>

              <div>
                <p className="text-xs uppercase font-bold">
                  Your momentum
                </p>

                <h3 className="text-2xl font-bold">
                  3-task streak!
                </h3>

                <p className="text-sm opacity-70">
                  Every completed task counts.
                </p>
              </div>

            </div>

            <progress
              className="progress progress-primary w-full mt-5"
              value={60}
              max={100}
              aria-label="Example daily progress"
            />
          </div>

          <div className="flex gap-6 mt-8 text-sm">

            <span className="flex items-center gap-2">
              <CircleCheck size={18} />
              Stay organized
            </span>

            <span className="flex items-center gap-2">
              <TrendingUp size={18} />
              Build consistency
            </span>

          </div>

        </div>

        <p className="text-xs opacity-50">
          TaskBloom — Student Productivity Manager
        </p>

      </section>

      {/* Authentication panel */}
      <section className="flex flex-col items-center justify-center p-6 sm:p-12">

        <div className="w-full max-w-md">

          <div className="flex lg:hidden items-center gap-3 mb-8">
            <div className="bg-primary rounded-xl p-3">
              <Sprout size={26} />
            </div>

            <h1 className="text-xl font-bold">
              TaskBloom.
            </h1>
          </div>

          <div className="card bg-base-100 border border-base-300 shadow-sm">
            <div className="card-body p-6 sm:p-9">
              {children}
            </div>
          </div>

          <p className="text-center text-xs opacity-50 mt-6">
            © {new Date().getFullYear()} TaskBloom
          </p>

        </div>

      </section>

    </main>
  );
}
