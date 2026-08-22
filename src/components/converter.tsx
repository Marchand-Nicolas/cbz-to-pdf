"use client";

import { useCallback, useRef, useState, type DragEvent } from "react";
import {
  convertCbzToPdf,
  pdfNameFromCbz,
  type ConvertProgress,
} from "@/lib/cbz-to-pdf";

type Job = {
  id: string;
  file: File;
  status: "queued" | "converting" | "done" | "error";
  progress: ConvertProgress | null;
  error: string | null;
  url: string | null;
  pdfName: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function stageLabel(progress: ConvertProgress | null, status: Job["status"]) {
  if (status === "queued") return "Waiting";
  if (status === "error") return "Failed";
  if (status === "done") return "Ready";
  if (!progress) return "Starting";
  if (progress.stage === "reading") return "Reading archive";
  if (progress.stage === "extracting") return "Extracting pages";
  if (progress.stage === "building") {
    return `Page ${progress.current} of ${progress.total}`;
  }
  return "Done";
}

export function Converter() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dragging, setDragging] = useState(false);
  const busy = jobs.some((j) => j.status === "converting");

  const updateJob = useCallback((id: string, patch: Partial<Job>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  const runJob = useCallback(
    async (job: Job) => {
      updateJob(job.id, { status: "converting", error: null });
      try {
        const blob = await convertCbzToPdf(job.file, (progress) => {
          updateJob(job.id, { progress });
        });
        const url = URL.createObjectURL(blob);
        updateJob(job.id, { status: "done", url });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Conversion failed.";
        updateJob(job.id, { status: "error", error: message });
      }
    },
    [updateJob],
  );

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) =>
        f.name.toLowerCase().endsWith(".cbz"),
      );
      if (files.length === 0) return;

      const next: Job[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
        file,
        status: "queued",
        progress: null,
        error: null,
        url: null,
        pdfName: pdfNameFromCbz(file.name),
      }));

      setJobs((prev) => [...next, ...prev]);

      for (const job of next) {
        await runJob(job);
      }
    },
    [runJob],
  );

  const filesFromDataTransfer = (dt: DataTransfer): File[] => {
    const files: File[] = [];
    if (dt.items?.length) {
      for (const item of Array.from(dt.items)) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
    }
    if (files.length === 0) {
      files.push(...Array.from(dt.files));
    }
    return files;
  };

  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    setDragging(true);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    void addFiles(filesFromDataTransfer(e.dataTransfer));
  };

  const clearDone = () => {
    setJobs((prev) => {
      for (const job of prev) {
        if (job.url) URL.revokeObjectURL(job.url);
      }
      return prev.filter((j) => j.status === "converting" || j.status === "queued");
    });
  };

  return (
    <div className="flex w-full max-w-2xl flex-col gap-8">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={onDragOver}
        onDragEnter={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-colors ${
          dragging
            ? "border-emerald-400 bg-emerald-500/10"
            : "border-zinc-300 bg-white/60 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900/50 dark:hover:border-zinc-500"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".cbz,application/vnd.comicbook+zip,application/zip"
          multiple
          className="sr-only pointer-events-none"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
          Local conversion
        </span>
        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Drop CBZ files here
        </p>
        <p className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
          Files never leave your device. Each archive is unzipped in the
          browser and turned into a PDF page-by-page.
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className="mt-2 rounded-full bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          Choose files
        </button>
      </div>

      {jobs.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-500">Queue</h2>
            <button
              type="button"
              onClick={clearDone}
              disabled={busy}
              className="text-xs text-zinc-500 hover:text-zinc-800 disabled:opacity-40 dark:hover:text-zinc-200"
            >
              Clear finished
            </button>
          </div>
          <ul className="flex flex-col gap-3">
            {jobs.map((job) => {
              const pct =
                job.status === "done"
                  ? 100
                  : job.progress && job.progress.total
                    ? Math.round(
                        (job.progress.current / job.progress.total) * 100,
                      )
                    : 0;
              return (
                <li
                  key={job.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-900 dark:text-zinc-50">
                        {job.file.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatBytes(job.file.size)} ·{" "}
                        {stageLabel(job.progress, job.status)}
                      </p>
                    </div>
                    {job.status === "done" && job.url && (
                      <a
                        href={job.url}
                        download={job.pdfName}
                        className="shrink-0 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                      >
                        Download PDF
                      </a>
                    )}
                  </div>
                  {job.status !== "error" && (
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                  {job.error && (
                    <p className="mt-2 text-sm text-red-500">{job.error}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
