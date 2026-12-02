"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useFetchVerifiedLandowners } from "@/services/fetchverifiedLandowners";
import {LuChevronDown,LuChevronLeft, LuChevronRight,LuCircleCheck,
  LuDownload, LuEllipsisVertical, LuFilter,LuSearch,LuShieldCheck, LuUsersRound, LuX,
} from "@/components/ui/icons";

type LandownerTab = "All Landowners" | "Verified Landowners";
type LandownerStatus = "Verified";

type Landowner = {
  id: string;
  initials: string;
  name: string;
  landownerId: string;
  village: string;
  district: string;
  status: LandownerStatus;
};

const tabs: Array<{ label: LandownerTab; icon: ReactNode }> = [
  { label: "All Landowners", icon: <LuUsersRound aria-hidden="true" /> },
  { label: "Verified Landowners", icon: <LuCircleCheck aria-hidden="true" /> },
];

const statusStyles: Record<LandownerStatus, string> = { Verified: "bg-emerald-100 text-emerald-700" };

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white shadow-[0_7px_24px_rgba(15,46,34,0.04)] ${className}`}>{children}</section>;
}

function MetricCard({ value, label, icon, cardClass, iconClass }: { value: string; label: string; icon: ReactNode; cardClass: string; iconClass: string }) {
  return (
    <article className={`flex min-h-[118px] items-center gap-4 rounded-xl border border-white/70 px-4 shadow-[0_5px_18px_rgba(15,46,34,0.03)] ${cardClass}`}>
      <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[28px] ${iconClass}`}>{icon}</span>
      <div className="min-w-0"><p className="text-[25px] font-extrabold leading-none tracking-[-0.035em] text-slate-950">{value}</p><p className="mt-2 text-[11px] font-semibold text-slate-700">{label}</p></div>
    </article>
  );
}

function Avatar({ initials, className = "bg-slate-100 text-slate-600" }: { initials: string; className?: string }) {
  return <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[8px] font-bold ${className}`}>{initials}</span>;
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="block min-w-[112px]"><span className="mb-1.5 block text-[9px] font-semibold text-slate-500">{label}</span><span className="relative block"><select value={value} onChange={(event) => onChange(event.target.value)} className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-7 text-[9px] font-semibold text-slate-600 outline-none focus:border-emerald-600"><option>{`All ${label.toLowerCase().startsWith("district") ? "Districts" : "Types"}`}</option>{options.map((option) => <option key={option}>{option}</option>)}</select><LuChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs" aria-hidden="true" /></span></label>
  );
}

export default function AuthorityVerifiedLandowners() {
  const { landowners: storedLandowners, status, error, retry } = useFetchVerifiedLandowners();
  const [activeTab, setActiveTab] = useState<LandownerTab>("All Landowners");
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("All Districts");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const landowners = useMemo<Landowner[]>(() => storedLandowners.map((landowner) => {
    const id = landowner._id;
    return {
      id,
      initials: landowner.fullName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      name: landowner.fullName,
      landownerId: landowner._id,
      village: landowner.address?.city || "—",
      district: landowner.address?.district || "—",
      status: "Verified" as const,
    };
  }), [storedLandowners]);

  const filteredLandowners = useMemo(() => landowners.filter((landowner) => {
    const matchesTab = activeTab === "All Landowners" || landowner.status === "Verified";
    const matchesSearch = `${landowner.name} ${landowner.landownerId} ${landowner.village} ${landowner.district}`.toLowerCase().includes(search.toLowerCase());
    const matchesDistrict = districtFilter === "All Districts" || landowner.district === districtFilter;
    return matchesTab && matchesSearch && matchesDistrict;
  }), [activeTab, districtFilter, landowners, search]);

  const selectedLandowner = landowners.find((landowner) => landowner.id === selectedId) ?? null;
  const defaultView = activeTab === "All Landowners" && !search && districtFilter === "All Districts";
  const displayTotal = defaultView ? landowners.length : filteredLandowners.length;
  const firstVisible = filteredLandowners.length ? (page - 1) * rowsPerPage + 1 : 0;
  const lastVisible = Math.min(page * rowsPerPage, filteredLandowners.length);
  const pageCount = Math.max(1, Math.ceil(filteredLandowners.length / rowsPerPage));
  const pageNumbers = Array.from({ length: Math.min(pageCount, 5) }, (_, index) => index + 1);
  const districtOptions = Array.from(new Set(landowners.map((landowner) => landowner.district).filter((district) => district !== "—")));

  function resetFilters() {
    setSearch(""); setDistrictFilter("All Districts"); setPage(1);
  }

  function exportReport() {
    const header = "Name,Landowner ID,City,District ID,Status";
    const rows = filteredLandowners.map((landowner) => [landowner.name, landowner.landownerId, landowner.village, landowner.district, landowner.status].join(","));
    const url = URL.createObjectURL(new Blob([[header, ...rows].join("\n")], { type: "text/csv" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "landowners-report.csv"; anchor.click(); URL.revokeObjectURL(url);
    setNotice("Landowners report exported successfully.");
  }

  return (
    <div className="min-h-full overflow-x-auto bg-[#f5f8f7] text-slate-800">
      <div className="mx-auto min-w-[1120px] max-w-[1500px] px-5 py-5">
        <header className="flex items-start justify-between gap-6"><div><h1 className="text-[29px] font-extrabold tracking-[-0.04em] text-slate-950">Verified Landowners</h1><p className="mt-1 text-[12px] text-slate-500">Landowners with verified records in your working zone.</p></div><button type="button" onClick={exportReport} className="inline-flex h-10 items-center gap-2 rounded-lg border border-emerald-700 bg-white px-5 text-[11px] font-semibold text-emerald-800 shadow-sm hover:bg-emerald-50"><LuDownload className="text-base" aria-hidden="true" />Export Report</button></header>

        <nav className="mt-6 grid max-w-[420px] grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="Landowner sections">
          {tabs.map((tab) => <button key={tab.label} type="button" onClick={() => { setActiveTab(tab.label); setPage(1); }} className={`flex h-12 items-center justify-center gap-2 border-b-[4px] text-[10px] font-semibold transition-colors ${activeTab === tab.label ? "border-emerald-700 bg-emerald-50/40 text-emerald-800" : "border-transparent text-slate-600 hover:bg-slate-50"}`}><span className="text-base">{tab.icon}</span>{tab.label}</button>)}
        </nav>

        {notice && <div className="mt-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-[10px] font-medium text-emerald-800">{notice}<button type="button" onClick={() => setNotice("")} className="rounded p-1 hover:bg-emerald-100" aria-label="Dismiss message"><LuX aria-hidden="true" /></button></div>}
        {status === "loading" && <p role="status" className="mt-4 rounded-lg bg-white px-4 py-3 text-sm text-slate-600">Loading verified landowners…</p>}
        {error && <div role="alert" className="mt-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}<button type="button" onClick={retry} className="font-semibold underline">Retry</button></div>}

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_315px] items-start gap-4">
          <main className="min-w-0 space-y-4">
            <section className="grid grid-cols-2 gap-4" aria-label="Landowner summary">
              <MetricCard value={landowners.length.toLocaleString()} label="Landowners in Working Zone" icon={<LuUsersRound aria-hidden="true" />} cardClass="bg-gradient-to-br from-emerald-50 to-[#f1f9f4]" iconClass="bg-emerald-100 text-emerald-700" />
              <MetricCard value={landowners.length.toLocaleString()} label="Verified Landowners" icon={<LuShieldCheck aria-hidden="true" />} cardClass="bg-gradient-to-br from-emerald-50 to-[#eef9f3]" iconClass="bg-emerald-100 text-emerald-700" />
            </section>

            <Panel className="overflow-visible">
              <div className="flex items-end gap-3 px-3 pb-4 pt-4">
                <FilterSelect label="District ID" value={districtFilter} onChange={(value) => { setDistrictFilter(value); setPage(1); }} options={districtOptions} />
                <button type="button" onClick={resetFilters} className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-4 text-[9px] font-semibold text-slate-600 hover:bg-slate-50"><LuFilter aria-hidden="true" />Filters</button>
                <label className="relative block min-w-[215px] flex-1"><span className="sr-only">Search landowners</span><LuSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400" aria-hidden="true" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search landowners..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-[9px] outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /><LuSearch className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500" aria-hidden="true" /></label>
              </div>

              <div className="overflow-x-auto px-3">
                <table className="w-full min-w-[800px] text-left text-[8px]">
                  <thead><tr className="bg-slate-50 text-slate-600"><th className="rounded-l-lg px-2.5 py-3 font-semibold">Name</th><th className="px-2.5 py-3 font-semibold">Landowner ID</th><th className="px-2.5 py-3 font-semibold">City</th><th className="px-2.5 py-3 font-semibold">District ID</th><th className="px-2.5 py-3 font-semibold">Status</th><th className="rounded-r-lg px-2.5 py-3 text-center font-semibold">Action</th></tr></thead>
                  <tbody>
                    {filteredLandowners.slice((page - 1) * rowsPerPage, page * rowsPerPage).map((landowner) => (
                      <tr key={landowner.id} className="border-b border-slate-100 text-slate-600 hover:bg-slate-50">
                        <td className="px-2.5 py-2.5"><span className="flex min-w-[100px] items-center gap-2 font-bold text-slate-800"><Avatar initials={landowner.initials} />{landowner.name}</span></td>
                        <td className="px-2.5 py-2.5">{landowner.landownerId}</td>
                        <td className="px-2.5 py-2.5">{landowner.village}</td>
                        <td className="px-2.5 py-2.5">{landowner.district}</td>
                        <td className="px-2.5 py-2.5"><span className={`inline-flex min-w-[68px] justify-center rounded-md px-2 py-1.5 font-semibold ${statusStyles[landowner.status]}`}>{landowner.status}</span></td>
                        <td className="relative px-2.5 py-2.5"><div className="flex items-center justify-center gap-2"><button type="button" onClick={() => setSelectedId(landowner.id)} className="h-8 min-w-[58px] rounded-md border border-emerald-600 px-3 font-semibold text-emerald-700 hover:bg-emerald-50">View</button><button type="button" onClick={() => setMenuId((current) => current === landowner.id ? null : landowner.id)} aria-label={`More actions for ${landowner.name}`} className="rounded p-1.5 text-sm text-slate-600 hover:bg-slate-100"><LuEllipsisVertical aria-hidden="true" /></button></div>{menuId === landowner.id && <div className="absolute right-4 top-9 z-20 w-32 rounded-lg border border-slate-200 bg-white p-1.5 text-left shadow-xl"><button type="button" onClick={() => { setSelectedId(landowner.id); setMenuId(null); }} className="w-full rounded px-2 py-2 hover:bg-slate-50">View Details</button></div>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {status !== "loading" && !error && filteredLandowners.length === 0 && <div className="py-14 text-center text-[11px] text-slate-500">No landowners match the selected filters.</div>}
              </div>

              <div className="flex items-center justify-between gap-4 px-3 py-4 text-[9px] text-slate-500"><span>Showing {firstVisible} to {lastVisible} of {displayTotal.toLocaleString()} landowners</span><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 disabled:opacity-40"><LuChevronLeft aria-hidden="true" /></button>{pageNumbers.map((pageNumber) => <button key={pageNumber} type="button" onClick={() => setPage(pageNumber)} className={`h-8 w-8 rounded-md border font-semibold ${page === pageNumber ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-200 bg-white text-slate-600"}`}>{pageNumber}</button>)}{pageCount > 5 && <><span>...</span><button type="button" onClick={() => setPage(pageCount)} className="h-8 min-w-10 rounded-lg border border-slate-200 px-2">{pageCount}</button></>}<button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 disabled:opacity-40"><LuChevronRight aria-hidden="true" /></button></div><label className="relative"><select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(1); }} className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-[9px] font-semibold outline-none"><option value={10}>10 / page</option><option value={25}>25 / page</option><option value={50}>50 / page</option></select><LuChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" /></label></div>
            </Panel>
          </main>

          <aside>
            <Panel className="overflow-hidden">
              <div className="border-b border-slate-100 px-4 py-4"><h2 className="text-[12px] font-bold text-slate-900">In Your Working Zone</h2><p className="mt-1 text-[10px] text-slate-500">{landowners.length} verified landowners found.</p></div>
              <div className="px-4">{landowners.slice(0, 6).map((landowner) => <button key={landowner.id} type="button" onClick={() => setSelectedId(landowner.id)} className="flex w-full items-center gap-3 border-b border-slate-100 py-3 text-left last:border-b-0"><Avatar initials={landowner.initials} className="bg-emerald-100 text-emerald-800" /><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-semibold text-slate-800">{landowner.name}</span><span className="mt-1 block truncate text-[9px] text-slate-500">{landowner.village}</span></span><span className="text-[9px] font-semibold text-emerald-700">View</span></button>)}</div>
              {status === "success" && landowners.length === 0 && <p className="px-4 py-8 text-center text-[10px] text-slate-500">No verified landowners found.</p>}
            </Panel>
          </aside>
        </div>
      </div>

      {selectedLandowner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4" role="dialog" aria-modal="true" aria-labelledby="landowner-details-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between"><div><h2 id="landowner-details-title" className="text-xl font-bold text-slate-900">Verified Landowner</h2><p className="mt-1 text-[11px] text-slate-500">Landowner details for your working zone.</p></div><button type="button" onClick={() => setSelectedId(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close details"><LuX aria-hidden="true" /></button></div>
            <div className="mt-5 flex items-center gap-3"><Avatar initials={selectedLandowner.initials} className="h-11 w-11 bg-emerald-100 text-emerald-800 text-sm" /><div><p className="text-sm font-bold text-slate-800">{selectedLandowner.name}</p><p className="mt-1 text-[10px] text-slate-500">{selectedLandowner.landownerId}</p></div></div>
            <dl className="mt-5 divide-y divide-slate-100 text-[11px]">{[["City", selectedLandowner.village], ["District ID", selectedLandowner.district], ["Status", selectedLandowner.status]].map(([label, value]) => <div key={label} className="flex justify-between py-2.5"><dt className="text-slate-500">{label}</dt><dd className="font-semibold text-slate-700">{value}</dd></div>)}</dl>
            <button type="button" onClick={() => setSelectedId(null)} className="mt-6 h-10 w-full rounded-lg bg-emerald-700 text-[11px] font-semibold text-white hover:bg-emerald-800">Close</button>
          </div>
        </div>
      )}

    </div>
  );
}
