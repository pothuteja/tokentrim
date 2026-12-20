import { WorkloadOptimizer } from "@/components/WorkloadOptimizer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f9f9f8]">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="#top"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="18" height="18" rx="3" fill="#09090b" />
                <path
                  d="M4.5 6H13.5M4.5 9.5H10.5M4.5 13H7.5"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                />
              </svg>
              <span>TokenTrim</span>
            </a>
            <span className="hidden text-zinc-300 sm:inline">/</span>
            <span className="hidden text-xs font-medium text-zinc-500 sm:inline">
              by Meterline
            </span>
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 text-xs font-medium text-zinc-600"
          >
            <span className="hidden rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-600 md:inline">
              Rates checked Dec 2026
            </span>
            <a href="#workloads" className="hover:text-zinc-950">
              Calculator
            </a>
            <a href="#methodology" className="hover:text-zinc-950">
              FAQ
            </a>
          </nav>
        </div>
      </header>

      <main id="top" className="flex-1">
        <WorkloadOptimizer />
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
          <p>
            TokenTrim · Free LLM cost audit tool for Meterline (fictional company, Credex Round 1).
          </p>
          <p className="font-mono text-[11px]">
            18 models · 6 providers · deterministic engine
          </p>
        </div>
      </footer>
    </div>
  );
}