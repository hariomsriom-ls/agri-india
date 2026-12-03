"use client";
import {LuArrowDown,LuArrowUp,LuBan,LuChevronDown,LuChevronLeft,LuChevronRight,LuCircleCheck,
  LuCircleX,LuClock3,LuDownload,LuEllipsis,LuExpand,LuEye,LuFileSpreadsheet,LuFileText,
  LuFilter,LuSearch,LuShare2,LuUpload, LuUserRound,LuUsersRound,LuShieldCheck
} from "react-icons/lu";
import { useMemo, useState } from "react";
import { useFetchDocuments } from "@/services/fetchDocuments";
import { useFetchLands } from "@/services/fetchLands";
import { useFetchVerifiedLandowners } from "@/services/fetchverifiedLandowners";
import { useFetchVerifiedWorkers } from "@/services/fetchverifiedWorkers";
import type { UserDocument } from "@/features/landowner-Worker-authority/documentsdata";
import type { LandRecord } from "@/features/landowner-Worker-authority/landsdata";
import type { VerifiedLandowner } from "@/features/landowner-Worker-authority/verifiedlandownerdata";
import type { VerifiedWorker } from "@/features/landowner-Worker-authority/verifiedworkerdata";


type DocumentGroup = "Authority Documents" | "Landowner Documents" | "Worker Documents";
type DocumentStatus = "Approved" | "Pending Review" | "Rejected";

type DocumentRecord = {
  id: string;
  name: string;
  uploadedBy: string;
  category: string;
  uploadedOn: string;
  status: DocumentStatus;
  group: DocumentGroup;
  fileUrl: string;
  image?: string;
  governmentId?: string;
};
/*const tabs: Array<{ label: DocumentGroup; icon: ReactNode }> = [
  { label: "Authority Documents", icon: <LuFileText aria-hidden="true" /> },
  { label: "Landowner Documents", icon: <LuFileText aria-hidden="true" /> },
  { label: "Worker Documents", icon: <LuUsersRound aria-hidden="true" /> },
  { label: "Pending Worker Documents", icon: <LuUserRound aria-hidden="true" /> },*/
const tabs: DocumentGroup[] = ["Authority Documents", "Landowner Documents", "Worker Documents"];

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN");
}

function documentStatus(value?: string): DocumentStatus {
  return value === "Pending Review" || value === "Rejected" ? value : "Approved";
}

function landDocumentStatus(value: string): DocumentStatus {
  if (value.toLowerCase() === "pending") return "Pending Review";
  if (value.toLowerCase() === "rejected") return "Rejected";
  return "Approved";
}

function authorityRecords(documents: UserDocument[]): DocumentRecord[] {
  return documents.map((document) => ({
    id: document._id,
    name: document.name,
    uploadedBy: typeof document.documentFrom === "object" && document.documentFrom?.fullName
      ? document.documentFrom.fullName
      : "Authority",
    category: document.category,
    uploadedOn: formatDate(document.uploadDate || document.createdAt),
    status: documentStatus(document.status),
    group: "Authority Documents",
    fileUrl: document.fileUrl,
  }));
}

function landownerRecords(lands: LandRecord[], landowners: VerifiedLandowner[]): DocumentRecord[] {
  const ownersById = new Map(landowners.map((landowner) => [landowner._id, landowner]));
  return lands.flatMap((land) => {
    const owner = ownersById.get(String(land.landowner));
    const ownerName = owner?.fullName ?? "Landowner";
    const common = {
      uploadedBy: ownerName,
      status: landDocumentStatus(land.landStatus),
      group: "Landowner Documents" as const,
      image: owner?.image,
      governmentId: owner?.governmentId,
    };
    const records: DocumentRecord[] = [];

    if (land.landDocuments) {
      records.push({
        ...common,
        id: `${land._id}-land`,
        name: `Land Document - ${land.landCity}`,
        category: "Land Record",
        uploadedOn: formatDate(land.createdAt),
        fileUrl: land.landDocuments,
      });
    }
    if (land.landLeaseAgreements) {
      records.push({
        ...common,
        id: `${land._id}-lease`,
        name: `Lease Agreement - ${land.landCity}`,
        category: "Lease Agreement",
        uploadedOn: formatDate(land.updatedAt || land.createdAt),
        fileUrl: land.landLeaseAgreements,
      });
    }
    return records;
  });
}

function workerRecords(workers: VerifiedWorker[]): DocumentRecord[] {
  return workers.flatMap((worker) => {
    const records: DocumentRecord[] = [];
    if (worker.governmentid) {
      records.push({
        id: `${worker._id}-government-id`,
        name: `Government ID - ${worker.fullName}`,
        uploadedBy: worker.fullName,
        category: "Identity",
        uploadedOn: "—",
        status: "Approved",
        group: "Worker Documents",
        fileUrl: worker.governmentid,
        image: worker.image,
        governmentId: worker.governmentid,
      });
    }
    if (worker.image) {
      records.push({
        id: `${worker._id}-profile-image`,
        name: `Profile Image - ${worker.fullName}`,
        uploadedBy: worker.fullName,
        category: "Profile Image",
        uploadedOn: "—",
        status: "Approved",
        group: "Worker Documents",
        fileUrl: worker.image,
        image: worker.image,
        governmentId: worker.governmentid,
      });
    }
    return records;
  });
}

export default function AuthorityLeaseDocuments() {
  const authorityDocs = useFetchDocuments("authority");
  const { lands, status: landsStatus, error: landsError, retry: retryLands } = useFetchLands();
  const landownerData = useFetchVerifiedLandowners();
  const workerData = useFetchVerifiedWorkers();
  const [activeTab, setActiveTab] = useState<DocumentGroup>("Authority Documents");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const documents = useMemo(() => [
    ...authorityRecords(authorityDocs.documents),
    ...landownerRecords(lands, landownerData.landowners),
    ...workerRecords(workerData.workers),
  ], [authorityDocs.documents, landownerData.landowners, lands, workerData.workers]);

  const filteredDocuments = useMemo(() => documents.filter((document) => {
    const query = search.trim().toLowerCase();
    return document.group === activeTab && (!query ||
      `${document.name} ${document.uploadedBy} ${document.category} ${document.governmentId ?? ""}`.toLowerCase().includes(query));
  }), [activeTab, documents, search]);
  const selectedDocument = filteredDocuments.find((document) => document.id === selectedId)
    ?? filteredDocuments[0]
    ?? null;
  const pageCount = Math.max(1, Math.ceil(filteredDocuments.length / rowsPerPage));
  const pageDocuments = filteredDocuments.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const firstVisible = filteredDocuments.length ? (page - 1) * rowsPerPage + 1 : 0;
  const lastVisible = Math.min(page * rowsPerPage, filteredDocuments.length);

  const loadError = activeTab === "Authority Documents" ? authorityDocs.error
    : activeTab === "Landowner Documents" ? (landsError || landownerData.error)
      : workerData.error;
  const isLoading = activeTab === "Authority Documents" ? authorityDocs.status === "loading"
    : activeTab === "Landowner Documents" ? landsStatus === "loading" || landownerData.status === "loading"
      : workerData.status === "loading";
  const retry = activeTab === "Authority Documents" ? authorityDocs.retry
    : activeTab === "Landowner Documents" ? () => { retryLands(); landownerData.retry(); }
      : workerData.retry;

  function openDocument(document: DocumentRecord) {
    window.open(document.fileUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-full bg-[#f6f9f8] px-4 py-5 text-slate-800 lg:px-6">
      <div className="mx-auto max-w-[1480px]">
        <header>
          <h1 className="text-[29px] font-extrabold tracking-[-0.04em] text-slate-950">Documents Management</h1>
          <p className="mt-1 text-[13px] text-slate-500">Browse authority, landowner, and worker documents in your working zone.</p>
        </header>

        <nav className="mt-6 grid max-w-[780px] grid-cols-3 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-label="Document categories">
          {tabs.map((tab) => <button key={tab} type="button" onClick={() => { setActiveTab(tab); setPage(1); setSearch(""); setSelectedId(null); }} className={`h-11 border-b-[3px] text-[11px] font-semibold transition-colors ${activeTab === tab ? "border-emerald-700 bg-emerald-50/40 text-emerald-800" : "border-transparent text-slate-600 hover:bg-slate-50"}`}>{tab}</button>)}
        </nav>

        <section className="mt-5 grid grid-cols-3 gap-4" aria-label="Document summary">
          {tabs.map((tab) => <article key={tab} className="flex min-h-[92px] items-center gap-4 rounded-xl border border-white/70 bg-white px-4 shadow-sm"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-xl text-emerald-700"><LuShieldCheck aria-hidden="true" /></span><div><p className="text-2xl font-extrabold text-slate-950">{documents.filter((document) => document.group === tab).length.toLocaleString()}</p><p className="text-[11px] font-semibold text-slate-600">{tab}</p></div></article>)}
        </section>

        {loadError && <div role="alert" className="mt-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}<button type="button" onClick={retry} className="font-semibold underline">Retry</button></div>}

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-4">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-4 px-4 py-4">
              <div><h2 className="text-[15px] font-bold text-slate-900">{activeTab}</h2><p className="mt-1 text-[10px] text-slate-500">{filteredDocuments.length} documents</p></div>
              <label className="relative block w-[285px]"><span className="sr-only">Search documents</span><LuSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400" aria-hidden="true" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search documents..." className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[11px] outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label>
            </div>
            <div className="overflow-x-auto px-3">
              <table className="w-full min-w-[650px] text-left text-[10px]">
                <thead><tr className="bg-slate-50 text-slate-600"><th className="rounded-l-lg px-3 py-3 font-semibold">Document Name</th><th className="px-3 py-3 font-semibold">Uploaded By</th><th className="px-3 py-3 font-semibold">Category</th><th className="px-3 py-3 font-semibold">Date Uploaded</th><th className="px-3 py-3 font-semibold">Status</th><th className="rounded-r-lg px-3 py-3 text-center font-semibold">Actions</th></tr></thead>
                <tbody>{pageDocuments.map((document) => <tr key={document.id} className={`border-b border-slate-100 hover:bg-slate-50 ${selectedDocument?.id === document.id ? "bg-emerald-50/30" : ""}`}>
                  <td className="px-3 py-3"><button type="button" onClick={() => setSelectedId(document.id)} className="flex max-w-[240px] items-center gap-2 truncate text-left font-medium text-slate-700 hover:text-emerald-800"><LuFileText className="shrink-0 text-red-500" aria-hidden="true" />{document.name}</button></td>
                  <td className="px-3 py-3"><span className="flex items-center gap-2 text-slate-600">{document.image ? <img src={document.image} alt="" className="h-7 w-7 rounded-full object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[8px] font-bold">{document.uploadedBy.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span>}{document.uploadedBy}</span></td>
                  <td className="px-3 py-3 text-slate-600">{document.category}</td><td className="px-3 py-3 text-slate-600">{document.uploadedOn}</td>
                  <td className="px-3 py-3"><span className="rounded-md bg-emerald-100 px-2.5 py-1.5 font-semibold text-emerald-700">{document.status}</span></td>
                  <td className="px-3 py-3"><div className="flex justify-center gap-2"><button type="button" onClick={() => setSelectedId(document.id)} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:border-emerald-500 hover:text-emerald-700" aria-label={`View ${document.name}`}><LuEye aria-hidden="true" /></button><button type="button" onClick={() => openDocument(document)} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:border-emerald-500 hover:text-emerald-700" aria-label={`Open ${document.name}`}><LuDownload aria-hidden="true" /></button></div></td>
                </tr>)}</tbody>
              </table>
              {isLoading && <p role="status" className="py-12 text-center text-sm text-slate-500">Loading documents…</p>}
              {!isLoading && !loadError && filteredDocuments.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No documents found for this tab.</p>}
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-4 text-[10px] text-slate-500"><span>Showing {firstVisible} to {lastVisible} of {filteredDocuments.length} documents</span><div className="flex items-center gap-3"><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 disabled:opacity-40" aria-label="Previous page"><LuChevronLeft aria-hidden="true" /></button><span>Page {page} of {pageCount}</span><button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 disabled:opacity-40" aria-label="Next page"><LuChevronRight aria-hidden="true" /></button><label><span className="sr-only">Rows per page</span><select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(1); }} className="h-8 rounded-md border border-slate-200 bg-white px-2"><option value={10}>10 / page</option><option value={20}>20 / page</option><option value={50}>50 / page</option></select></label></div></div>
          </section>

          <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Selected document details">
            <h2 className="text-[13px] font-bold text-slate-900">Document Details</h2>
            {selectedDocument ? <>
              {selectedDocument.image && <img src={selectedDocument.image} alt={`${selectedDocument.uploadedBy} profile`} className="mt-4 h-16 w-16 rounded-full object-cover" />}
              <h3 className="mt-4 break-words text-sm font-semibold text-slate-800">{selectedDocument.name}</h3>
              <dl className="mt-4 space-y-3 text-[10px]">{[["Category", selectedDocument.category], ["Uploaded By", selectedDocument.uploadedBy], ["Date Uploaded", selectedDocument.uploadedOn], ["Government ID", selectedDocument.governmentId ?? "—"], ["Status", selectedDocument.status]].map(([label, value]) => <div key={label} className="grid grid-cols-[90px_minmax(0,1fr)] gap-2"><dt className="text-slate-500">{label}</dt><dd className="break-all text-right font-medium text-slate-700">{value}</dd></div>)}</dl>
              <button type="button" onClick={() => openDocument(selectedDocument)} className="mt-5 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 text-[10px] font-semibold text-white hover:bg-emerald-800"><LuDownload aria-hidden="true" /> Open document</button>
            </> : <p className="mt-4 text-[11px] text-slate-500">Select a document to see its details.</p>}
          </aside>
        </div>
      </div>
    </div>
  );
}
