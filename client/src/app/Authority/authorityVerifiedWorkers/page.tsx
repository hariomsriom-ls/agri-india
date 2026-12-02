"use client";

import { useMemo, useState } from "react";
import { useFetchVerifiedWorkers } from "@/services/fetchverifiedWorkers";
import {
  LuChevronLeft,
  LuChevronRight,
  LuHardHat,
  LuSearch,
  LuShieldCheck,
  LuUsersRound,
  LuX,
} from "@/components/ui/icons";

type VerifiedWorker = {
  id: string;
  name: string;
  workerId: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  workingTime: string;
  salary: string;
};

function SummaryCard({ value, label, icon, className }: {
  value: string;
  label: string;
  icon: React.ReactNode;
  className: string;
}) {
  return (
    <article className={`flex min-h-[88px] items-center gap-4 rounded-xl border border-white/70 px-4 shadow-[0_5px_18px_rgba(15,46,34,0.025)] ${className}`}>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/70 text-[28px] text-emerald-700">{icon}</span>
      <div>
        <p className="text-[25px] font-extrabold leading-none tracking-[-0.035em] text-slate-950">{value}</p>
        <p className="mt-2 text-[11px] font-semibold text-slate-700">{label}</p>
      </div>
    </article>
  );
}

export default function AuthorityVerifiedWorkers() {
  const { workers: storedWorkers, status, error, retry } = useFetchVerifiedWorkers();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const workers = useMemo<VerifiedWorker[]>(() => storedWorkers.map((worker) => ({
    id: worker._id,
    name: worker.fullName,
    workerId: worker._id,
    city: worker.address?.city || "—",
    state: worker.address?.state || "—",
    phone: worker.mobileNumber ? String(worker.mobileNumber) : "—",
    email: worker.email || "—",
    dateOfBirth: worker.DOB ? new Date(worker.DOB).toLocaleDateString("en-IN") : "—",
    workingTime: worker.workingTime == null ? "—" : String(worker.workingTime),
    salary: worker.workerSalary == null ? "—" : worker.workerSalary.toLocaleString("en-IN"),
  })), [storedWorkers]);

  const filteredWorkers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return workers.filter((worker) => !query ||
      [worker.name, worker.workerId, worker.phone, worker.email, worker.city].some((value) => value.toLowerCase().includes(query))
    );
  }, [search, workers]);

  const selectedWorker = workers.find((worker) => worker.id === selectedId) ?? null;
  const pageCount = Math.max(1, Math.ceil(filteredWorkers.length / rowsPerPage));
  const pageWorkers = filteredWorkers.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const firstVisible = filteredWorkers.length ? (page - 1) * rowsPerPage + 1 : 0;
  const lastVisible = Math.min(page * rowsPerPage, filteredWorkers.length);

  function exportReport() {
    const header = "Name,Worker ID,Phone,Email,City,State ID,Working Time,Salary";
    const rows = filteredWorkers.map((worker) => [worker.name, worker.workerId, worker.phone, worker.email, worker.city, worker.state, worker.workingTime, worker.salary]
      .map((value) => `"${value.replaceAll('"', '""')}"`).join(","));
    const url = URL.createObjectURL(new Blob([[header, ...rows].join("\n")], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "verified-workers.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-full bg-[#f5f8f7] px-3 py-4 text-slate-800 sm:px-5 lg:px-6">
      <div className="mx-auto max-w-[1320px]">
        <header className="flex items-start justify-between gap-6">
          <div>
            <h1 className="text-[28px] font-extrabold tracking-[-0.04em] text-slate-950">Verified Workers</h1>
            <p className="mt-1 text-[13px] text-slate-500">Workers in your authority working zone.</p>
          </div>
          <button type="button" onClick={exportReport} disabled={workers.length === 0} className="h-10 rounded-lg border border-emerald-700 bg-white px-5 text-[11px] font-semibold text-emerald-800 shadow-sm hover:bg-emerald-50 disabled:opacity-50">Export Report</button>
        </header>

        <section className="mt-4 grid gap-4 sm:grid-cols-2" aria-label="Verified worker summary">
          <SummaryCard value={workers.length.toLocaleString()} label="Workers in Working Zone" icon={<LuUsersRound aria-hidden="true" />} className="bg-gradient-to-br from-blue-50 to-[#eff8ff]" />
          <SummaryCard value={workers.length.toLocaleString()} label="Verified Workers" icon={<LuShieldCheck aria-hidden="true" />} className="bg-gradient-to-br from-emerald-50 to-[#effbfa]" />
        </section>

        {status === "loading" && <p role="status" className="mt-4 rounded-lg bg-white px-4 py-3 text-sm text-slate-600">Loading verified workers…</p>}
        {error && <div role="alert" className="mt-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}<button type="button" onClick={retry} className="font-semibold underline">Retry</button></div>}

        <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-[0_7px_24px_rgba(15,46,34,0.04)]">
          <div className="flex items-center gap-4 pb-4">
            <label className="relative block min-w-[240px] flex-1">
              <span className="sr-only">Search verified workers</span>
              <LuSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-slate-500" aria-hidden="true" />
              <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by name, ID, phone, or city..." className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/40 pl-10 pr-3 text-[11px] outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-100" />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[10px]">
              <thead><tr className="bg-slate-50 text-slate-600"><th className="rounded-l-lg px-3 py-3 text-center font-semibold">#</th><th className="px-3 py-3 font-semibold">Name</th><th className="px-3 py-3 font-semibold">Worker ID</th><th className="px-3 py-3 font-semibold">City</th><th className="px-3 py-3 font-semibold">Phone</th><th className="px-3 py-3 text-center font-semibold">Status</th><th className="rounded-r-lg px-3 py-3 text-center font-semibold">Action</th></tr></thead>
              <tbody>
                {pageWorkers.map((worker, index) => (
                  <tr key={worker.id} className="border-b border-slate-100 text-slate-600 hover:bg-slate-50">
                    <td className="px-3 py-3 text-center font-semibold">{firstVisible + index}</td>
                    <td className="px-3 py-3 font-semibold text-slate-800">{worker.name}</td>
                    <td className="px-3 py-3">{worker.workerId}</td>
                    <td className="px-3 py-3">{worker.city}</td>
                    <td className="px-3 py-3">{worker.phone}</td>
                    <td className="px-3 py-3 text-center"><span className="inline-flex min-w-[70px] justify-center rounded-md bg-emerald-100 px-2.5 py-1.5 font-semibold text-emerald-700">Verified</span></td>
                    <td className="px-3 py-3 text-center"><button type="button" onClick={() => setSelectedId(worker.id)} className="h-8 min-w-[66px] rounded-md border border-emerald-600 px-4 font-semibold text-emerald-700 hover:bg-emerald-50">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {status !== "loading" && !error && filteredWorkers.length === 0 && <div className="py-14 text-center text-[11px] text-slate-500">No verified workers found.</div>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-1 pb-1 pt-5 text-[10px] text-slate-500">
            <span>Showing {firstVisible} to {lastVisible} of {filteredWorkers.length} workers</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-50 disabled:opacity-40" aria-label="Previous page"><LuChevronLeft aria-hidden="true" /></button>
              <span>Page {page} of {pageCount}</span>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-50 disabled:opacity-40" aria-label="Next page"><LuChevronRight aria-hidden="true" /></button>
              <label className="ml-2"><span className="sr-only">Rows per page</span><select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(1); }} className="h-8 rounded-md border border-slate-200 bg-white px-2"><option value={10}>10 / page</option><option value={25}>25 / page</option><option value={50}>50 / page</option></select></label>
            </div>
          </div>
        </section>
      </div>

      {selectedWorker && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4" role="dialog" aria-modal="true" aria-labelledby="verified-worker-title"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 id="verified-worker-title" className="text-xl font-bold text-slate-900">Verified Worker</h2><p className="mt-1 text-[11px] text-slate-500">Worker details in your working zone.</p></div><button type="button" onClick={() => setSelectedId(null)} aria-label="Close worker details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><LuX aria-hidden="true" /></button></div><div className="mt-5 flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-xl text-emerald-700"><LuHardHat aria-hidden="true" /></span><div><p className="text-sm font-bold text-slate-800">{selectedWorker.name}</p><p className="mt-1 text-[10px] text-slate-500">{selectedWorker.workerId}</p></div></div><dl className="mt-5 divide-y divide-slate-100 text-[11px]">{[["Email", selectedWorker.email], ["Phone", selectedWorker.phone], ["City", selectedWorker.city], ["State ID", selectedWorker.state], ["Date of Birth", selectedWorker.dateOfBirth], ["Working Time", selectedWorker.workingTime], ["Salary", selectedWorker.salary], ["Status", "Verified"]].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-6 py-2.5"><dt className="text-slate-500">{label}</dt><dd className="text-right font-semibold text-slate-700">{value}</dd></div>)}</dl><button type="button" onClick={() => setSelectedId(null)} className="mt-6 h-10 w-full rounded-lg bg-emerald-700 text-[11px] font-semibold text-white hover:bg-emerald-800">Close</button></div></div>}
    </div>
  );
}
