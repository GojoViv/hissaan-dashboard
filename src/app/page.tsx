"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Package,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Truck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const USD_TO_INR = 84;
const formatINR = (val: number) => {
  if (val >= 1_00_00_000) return `₹${(val / 1_00_00_000).toFixed(2)} Cr`;
  if (val >= 1_00_000) return `₹${(val / 1_00_000).toFixed(2)} L`;
  return `₹${val.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
};
const fmtDate = (d: string) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      })
    : "—";

interface PO {
  id: number;
  unit: string;
  po_number: string;
  part_number: string;
  po_qty: number;
  price_usd: number;
  value_usd: number;
  invoice_number: string;
  due_date: string;
  payment_status: string;
  bill_of_lading: string;
  bl_date: string;
}

interface StockItem {
  part_number: string;
  quantity: number;
  snapshot_date: string;
  price_usd: number;
  value_usd: number;
}

export default function Dashboard() {
  const [data, setData] = useState<{
    stock: StockItem[];
    purchase_orders: PO[];
  } | null>(null);
  const [filter, setFilter] = useState<"ALL" | "USA" | "CANADA">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "RECEIVED">("ALL");
  const [sortField, setSortField] = useState<keyof PO>("due_date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 15;

  useEffect(() => {
    fetch("/data.json")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { stock, purchase_orders } = data;

  const stockValueUSD = stock.reduce((s, i) => s + (i.value_usd || 0), 0);
  const openPOs = purchase_orders.filter((p) => p.payment_status === "0");
  const receivedPOs = purchase_orders.filter((p) => p.payment_status === "RECEIVED");
  const openValueUSD = openPOs.reduce((s, p) => s + (p.value_usd || 0), 0);
  const openUSA = openPOs.filter((p) => p.unit === "USA").reduce((s, p) => s + (p.value_usd || 0), 0);
  const openCA = openPOs.filter((p) => p.unit === "CANADA").reduce((s, p) => s + (p.value_usd || 0), 0);
  const inTransit = openPOs.filter((p) => p.bill_of_lading && p.bl_date);
  const inTransitValue = inTransit.reduce((s, p) => s + (p.value_usd || 0), 0);
  const overdue = openPOs.filter((p) => p.due_date && new Date(p.due_date) < new Date());

  const topStock = [...stock]
    .sort((a, b) => (b.value_usd || 0) - (a.value_usd || 0))
    .slice(0, 12)
    .map((s) => ({
      part: s.part_number,
      value: Math.round((s.value_usd || 0) * USD_TO_INR),
      qty: s.quantity,
    }));

  const poByUnit = [
    { name: "USA Open", value: Math.round(openUSA * USD_TO_INR) },
    { name: "Canada Open", value: Math.round(openCA * USD_TO_INR) },
    {
      name: "Received",
      value: Math.round(
        receivedPOs.reduce((s, p) => s + (p.value_usd || 0), 0) * USD_TO_INR
      ),
    },
  ];

  const filtered = purchase_orders
    .filter((p) => filter === "ALL" || p.unit === filter)
    .filter((p) => {
      if (statusFilter === "ALL") return true;
      if (statusFilter === "OPEN") return p.payment_status === "0";
      if (statusFilter === "RECEIVED") return p.payment_status === "RECEIVED";
      return true;
    })
    .sort((a, b) => {
      const va = a[sortField] ?? "";
      const vb = b[sortField] ?? "";
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const sortBy = (field: keyof PO) => {
    if (sortField === field) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDir("desc");
    }
    setPage(0);
  };

  const SortIcon = ({ field }: { field: keyof PO }) =>
    sortField === field ? (
      sortDir === "asc" ? (
        <ChevronUp size={12} className="inline ml-1" />
      ) : (
        <ChevronDown size={12} className="inline ml-1" />
      )
    ) : null;

  const COLORS = [
    "#3b82f6","#8b5cf6","#06b6d4","#10b981","#f59e0b","#ef4444",
    "#ec4899","#84cc16","#f97316","#a78bfa","#34d399","#fb923c",
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-sans">
      {/* Header */}
      <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Supply Chain Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            GW Industries · March 2026 · All values in ₹ (@ ₹{USD_TO_INR}/USD)
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <div className="w-2 h-2 bg-green-400 rounded-full" />
          Live
        </div>
      </div>

      <div className="px-6 py-6 space-y-6 max-w-[1600px] mx-auto">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPICard
            icon={<Package size={18} className="text-blue-400" />}
            label="BCP Stock Value"
            value={formatINR(stockValueUSD * USD_TO_INR)}
            sub={`${stock.length} parts`}
            color="blue"
          />
          <KPICard
            icon={<DollarSign size={18} className="text-purple-400" />}
            label="Open PO Value"
            value={formatINR(openValueUSD * USD_TO_INR)}
            sub={`${openPOs.length} open orders`}
            color="purple"
          />
          <KPICard
            icon={<Truck size={18} className="text-cyan-400" />}
            label="In Transit"
            value={formatINR(inTransitValue * USD_TO_INR)}
            sub={`${inTransit.length} shipments`}
            color="cyan"
          />
          <KPICard
            icon={<AlertCircle size={18} className="text-rose-400" />}
            label="Overdue POs"
            value={formatINR(overdue.reduce((s, p) => s + (p.value_usd || 0), 0) * USD_TO_INR)}
            sub={`${overdue.length} orders`}
            color="rose"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 bg-white/5 rounded-xl p-5 border border-white/[0.08]">
            <p className="text-sm font-medium mb-4 text-gray-300">Top Parts by Stock Value</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topStock} margin={{ top: 0, right: 10, left: 10, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis
                  dataKey="part"
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                />
                <Tooltip
                  contentStyle={{
                    background: "#1a1a2e",
                    border: "1px solid #ffffff20",
                    borderRadius: 8,
                  }}
                  formatter={(v) => [formatINR(Number(v ?? 0)), "Value"]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {topStock.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white/5 rounded-xl p-5 border border-white/[0.08]">
            <p className="text-sm font-medium mb-4 text-gray-300">PO Value Breakdown</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={poByUnit} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis
                  type="number"
                  tick={{ fill: "#9ca3af", fontSize: 9 }}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  width={85}
                />
                <Tooltip
                  contentStyle={{
                    background: "#1a1a2e",
                    border: "1px solid #ffffff20",
                    borderRadius: 8,
                  }}
                  formatter={(v) => [formatINR(Number(v ?? 0)), "Value"]}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {poByUnit.map((_, i) => (
                    <Cell key={i} fill={["#8b5cf6", "#3b82f6", "#10b981"][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Unit summary strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              label: "USA Open POs",
              val: openUSA,
              count: openPOs.filter((p) => p.unit === "USA").length,
            },
            {
              label: "Canada Open POs",
              val: openCA,
              count: openPOs.filter((p) => p.unit === "CANADA").length,
            },
            {
              label: "USA Received",
              val: receivedPOs.filter((p) => p.unit === "USA").reduce((s, p) => s + (p.value_usd || 0), 0),
              count: receivedPOs.filter((p) => p.unit === "USA").length,
            },
            {
              label: "Canada Received",
              val: receivedPOs.filter((p) => p.unit === "CANADA").reduce((s, p) => s + (p.value_usd || 0), 0),
              count: receivedPOs.filter((p) => p.unit === "CANADA").length,
            },
          ].map((item, i) => (
            <div key={i} className="bg-white/5 rounded-xl px-4 py-3 border border-white/[0.08]">
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="text-lg font-semibold mt-1">{formatINR(item.val * USD_TO_INR)}</p>
              <p className="text-xs text-gray-500 mt-0.5">{item.count} orders</p>
            </div>
          ))}
        </div>

        {/* Stock table */}
        <div className="bg-white/5 rounded-xl border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-400" />
              <p className="text-sm font-medium">Current Stock — BCP Warehouse</p>
            </div>
            <span className="text-xs text-gray-500">{stock.length} parts</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-white/[0.08]">
                  <th className="text-left px-5 py-3">Part #</th>
                  <th className="text-right px-5 py-3">Qty</th>
                  <th className="text-right px-5 py-3">Unit Price (USD)</th>
                  <th className="text-right px-5 py-3">Value (INR)</th>
                  <th className="text-right px-5 py-3">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {[...stock]
                  .sort((a, b) => (b.value_usd || 0) - (a.value_usd || 0))
                  .map((s, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="px-5 py-3 font-mono text-blue-300">{s.part_number}</td>
                      <td className="px-5 py-3 text-right">{s.quantity?.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-3 text-right text-gray-400">${s.price_usd}</td>
                      <td className="px-5 py-3 text-right font-medium">
                        {formatINR((s.value_usd || 0) * USD_TO_INR)}
                      </td>
                      <td className="px-5 py-3 text-right text-gray-500">
                        {fmtDate(s.snapshot_date)}
                      </td>
                    </tr>
                  ))}
              </tbody>
              <tfoot>
                <tr className="bg-white/5 font-semibold text-sm">
                  <td className="px-5 py-3 text-gray-400">TOTAL</td>
                  <td />
                  <td />
                  <td className="px-5 py-3 text-right text-blue-300">
                    {formatINR(stockValueUSD * USD_TO_INR)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* PO Table */}
        <div className="bg-white/5 rounded-xl border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Package size={16} className="text-purple-400" />
              <p className="text-sm font-medium">Purchase Orders</p>
              <span className="text-xs text-gray-500 ml-1">
                ({filtered.length} of {purchase_orders.length})
              </span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {(["ALL", "USA", "CANADA"] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => { setFilter(u); setPage(0); }}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    filter === u
                      ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                      : "text-gray-500 border border-white/10 hover:bg-white/5"
                  }`}
                >
                  {u}
                </button>
              ))}
              <div className="w-px bg-white/10 mx-1" />
              {(["ALL", "OPEN", "RECEIVED"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => { setStatusFilter(s); setPage(0); }}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      : "text-gray-500 border border-white/10 hover:bg-white/5"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-white/[0.08]">
                  {(
                    [
                      ["po_number", "PO #"],
                      ["unit", "Unit"],
                      ["part_number", "Part"],
                      ["po_qty", "Qty"],
                      ["value_usd", "Value (INR)"],
                      ["due_date", "Due Date"],
                      ["invoice_number", "Invoice"],
                      ["payment_status", "Status"],
                    ] as [keyof PO, string][]
                  ).map(([field, label]) => (
                    <th
                      key={field}
                      className="text-left px-4 py-3 cursor-pointer hover:text-gray-300 select-none"
                      onClick={() => sortBy(field)}
                    >
                      {label}
                      <SortIcon field={field} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((p, i) => {
                  const isOverdue =
                    p.due_date &&
                    new Date(p.due_date) < new Date() &&
                    p.payment_status === "0";
                  return (
                    <tr
                      key={i}
                      className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                        isOverdue ? "bg-rose-500/5" : ""
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-blue-300">{p.po_number}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            p.unit === "USA"
                              ? "bg-blue-500/20 text-blue-300"
                              : "bg-purple-500/20 text-purple-300"
                          }`}
                        >
                          {p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-300">{p.part_number}</td>
                      <td className="px-4 py-2.5 text-right">{p.po_qty?.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        {formatINR((p.value_usd || 0) * USD_TO_INR)}
                      </td>
                      <td className={`px-4 py-2.5 text-sm ${isOverdue ? "text-rose-400 font-medium" : "text-gray-400"}`}>
                        {fmtDate(p.due_date)}
                      </td>
                      <td className="px-4 py-2.5 text-gray-400 text-xs">{p.invoice_number || "—"}</td>
                      <td className="px-4 py-2.5">
                        {p.payment_status === "RECEIVED" ? (
                          <span className="px-2 py-0.5 rounded text-xs bg-green-500/20 text-green-400">
                            Received
                          </span>
                        ) : p.payment_status === "0" ? (
                          <span
                            className={`px-2 py-0.5 rounded text-xs ${
                              isOverdue
                                ? "bg-rose-500/20 text-rose-400"
                                : "bg-yellow-500/20 text-yellow-400"
                            }`}
                          >
                            {isOverdue ? "Overdue" : "Open"}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-xs bg-gray-500/20 text-gray-400">
                            {p.payment_status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-gray-500">
              <span>
                Page {page + 1} of {totalPages} · {filtered.length} orders
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  className="px-3 py-1 rounded border border-white/10 disabled:opacity-30 hover:bg-white/5"
                >
                  Prev
                </button>
                <button
                  onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                  disabled={page === totalPages - 1}
                  className="px-3 py-1 rounded border border-white/10 disabled:opacity-30 hover:bg-white/5"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KPICard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  color: "blue" | "purple" | "cyan" | "rose";
}) {
  const borders = {
    blue: "border-blue-500/20",
    purple: "border-purple-500/20",
    cyan: "border-cyan-500/20",
    rose: "border-rose-500/20",
  };
  const bgs = {
    blue: "bg-blue-500/5",
    purple: "bg-purple-500/5",
    cyan: "bg-cyan-500/5",
    rose: "bg-rose-500/5",
  };
  return (
    <div className={`rounded-xl p-5 border ${borders[color]} ${bgs[color]}`}>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <span className="text-xs text-gray-400">{label}</span>
      </div>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{sub}</p>
    </div>
  );
}
