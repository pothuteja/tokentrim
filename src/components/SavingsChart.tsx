"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "@/lib/format";

interface LeverTotals {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

interface ChartDatum {
  name: string;
  savings: number;
  share: number;
  note: string;
  fill: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}

function isChartDatum(value: unknown): value is ChartDatum {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    "savings" in value &&
    "note" in value
  );
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!isChartDatum(item)) return null;

  return (
    <div className="rounded border border-zinc-300 bg-white px-3 py-2 shadow-sm">
      <p className="text-xs font-semibold text-zinc-950">{item.name}</p>
      <p className="mt-0.5 font-mono text-sm font-semibold text-teal-800 tabular-nums">
        {formatUsd(item.savings)}/mo ({item.share}%)
      </p>
      <p className="mt-1 max-w-52 text-[11px] leading-snug text-zinc-600">
        {item.note}
      </p>
    </div>
  );
}

export function SavingsChart({ leverTotals }: { leverTotals: LeverTotals }) {
  const total =
    leverTotals.downgrade +
    leverTotals.routing +
    leverTotals.caching +
    leverTotals.batch +
    leverTotals.committed;

  const pct = (val: number) => (total > 0 ? Math.round((val / total) * 100) : 0);

  const data: ChartDatum[] = [
    {
      name: "Downgrade",
      savings: Number(leverTotals.downgrade.toFixed(2)),
      share: pct(leverTotals.downgrade),
      note: "Lower-cost model meeting the selected quality tier",
      fill: "#115e59",
    },
    {
      name: "Routing",
      savings: Number(leverTotals.routing.toFixed(2)),
      share: pct(leverTotals.routing),
      note: "70% routine traffic routed to smaller model (frontier mode only)",
      fill: "#0f766e",
    },
    {
      name: "Caching",
      savings: Number(leverTotals.caching.toFixed(2)),
      share: pct(leverTotals.caching),
      note: "Repeated prefix billed at cache-read rate on active model",
      fill: "#52525b",
    },
    {
      name: "Batch",
      savings: Number(leverTotals.batch.toFixed(2)),
      share: pct(leverTotals.batch),
      note: "24h async discount applied to post-cache spend",
      fill: "#71717a",
    },
    {
      name: "Meterline 20%",
      savings: Number(leverTotals.committed.toFixed(2)),
      share: pct(leverTotals.committed),
      note: "Flat committed-capacity discount on remaining list price",
      fill: "#18181b",
    },
  ];

  if (total <= 0) {
    return (
      <div className="rounded border border-zinc-200 bg-zinc-50 px-4 py-8 text-center text-xs text-zinc-600">
        No optimization levers produced measurable savings on this workload.
      </div>
    );
  }

  return (
    <div
      className="grid gap-6 lg:grid-cols-5"
      role="img"
      aria-label="Monthly savings breakdown by optimization lever"
    >
      <div className="h-64 w-full lg:col-span-3">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="2 3" stroke="#e4e4e7" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: "#3f3f46", fontSize: 11 }}
              axisLine={{ stroke: "#d4d4d8" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) =>
                v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`
              }
              tick={{ fill: "#52525b", fontSize: 11, fontFamily: "var(--font-mono)" }}
              axisLine={false}
              tickLine={false}
              width={54}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f4f4f5" }} />
            <Bar dataKey="savings" radius={[2, 2, 0, 0]} maxBarSize={52} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Ledger table beside chart */}
      <div className="overflow-hidden rounded border border-zinc-200 lg:col-span-2">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-medium text-zinc-500">
            <tr>
              <th className="px-3 py-2">Lever</th>
              <th className="px-3 py-2 text-right">Savings/mo</th>
              <th className="px-3 py-2 text-right">Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 bg-white">
            {data.map((row) => (
              <tr key={row.name}>
                <td className="px-3 py-2.5 font-medium text-zinc-900">
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-[1px]"
                    style={{ backgroundColor: row.fill }}
                    aria-hidden="true"
                  />
                  {row.name}
                </td>
                <td className="px-3 py-2.5 text-right font-mono font-medium text-zinc-900 tabular-nums">
                  {formatUsd(row.savings)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-zinc-500 tabular-nums">
                  {row.share}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}