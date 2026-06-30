import { Sidebar } from './Sidebar';

export const AdminLayout = ({ title, description, actions, children }) => (
  <div className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
    <div className="mx-auto flex max-w-[1600px] gap-6">
      <Sidebar />

      <main className="min-h-[calc(100vh-2rem)] flex-1 rounded-[36px] border border-white/10 bg-white/55 p-6 shadow-[0_40px_120px_-50px_rgba(15,23,42,0.45)] backdrop-blur-3xl dark:bg-slate-950/40 sm:p-8">
        <div className="mb-8 flex flex-col gap-4 border-b border-slate-200/70 pb-6 dark:border-white/10 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">
              Content Dashboard
            </p>
            <div>
              <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
              {description ? (
                <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                  {description}
                </p>
              ) : null}
            </div>
          </div>

          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </div>

        {children}
      </main>
    </div>
  </div>
);
