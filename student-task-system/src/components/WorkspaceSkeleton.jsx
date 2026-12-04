export default function WorkspaceSkeleton() {
  return (
    <div
      className="space-y-5 mb-6"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">
        Loading your workspace...
      </span>

      <div aria-hidden="true" className="space-y-5">

        <div className="rounded-3xl bg-base-100 p-6">
          <div className="skeleton h-5 w-32 mb-4" />
          <div className="skeleton h-9 w-2/3 mb-4" />
          <div className="skeleton h-3 w-full" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="rounded-2xl bg-base-100 p-4"
            >
              <div className="skeleton h-8 w-8 mb-3" />
              <div className="skeleton h-3 w-20 max-w-full mb-3" />
              <div className="skeleton h-7 w-12" />
            </div>
          ))}
        </div>

        <div className="rounded-3xl bg-base-100 p-5 space-y-4">
          <div className="skeleton h-6 w-32" />

          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-3"
            >
              <div className="skeleton w-6 h-6 shrink-0" />

              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
