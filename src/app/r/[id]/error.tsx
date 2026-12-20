"use client";

import Link from "next/link";

export default function ReportError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-lg rounded-md border border-zinc-300 border-l-4 border-l-zinc-900 bg-white px-6 py-10 text-center"
    >
      <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
        Temporary error
      </p>
      <h1 className="mt-2 text-lg font-semibold text-zinc-950">
        Unable to load this report right now
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-zinc-600">
        The database request failed before finishing. Retry below—nothing was deleted.
      </p>
      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
        >
          Back to calculator
        </Link>
      </div>
    </div>
  );
}