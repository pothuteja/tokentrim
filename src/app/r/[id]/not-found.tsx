import Link from "next/link";

export default function ReportNotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-md border border-zinc-200 bg-white px-6 py-10 text-center">
      <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
        Report unavailable
      </p>
      <h1 className="mt-2 text-lg font-semibold text-zinc-950">
        We couldn&apos;t find that audit snapshot
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-zinc-600">
        The link may have a typo or the report ID does not exist. You can run a fresh estimate in under a minute.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex items-center justify-center rounded bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
      >
        Open calculator
      </Link>
    </div>
  );
}