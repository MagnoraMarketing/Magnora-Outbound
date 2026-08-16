"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Papa from "papaparse";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  XCircle,
  Copy,
  ArrowRight,
  ArrowLeft,
  PhoneCall,
  AlertCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ImportStepper } from "@/components/csv-import/stepper";
import { CSV_TARGET_FIELDS } from "@/lib/constants";
import { autoDetectMapping, validateRows, chunk, type ColumnMapping, type ValidationSummary } from "@/lib/csv";

const STEPS = ["Upload", "Preview", "Map Columns", "Import"];
const CHUNK_SIZE = 100;

type ParsedCsv = { headers: string[]; rows: Record<string, string>[] };

export function CsvImportWizard({ campaignId, campaignName }: { campaignId: string; campaignName: string }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [dragActive, setDragActive] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ValidationSummary | null>(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<{ inserted: number; skipped: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFile = useCallback((file: File) => {
    setParseError(null);
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setParseError("Please upload a .csv file.");
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        if (headers.length === 0 || results.data.length === 0) {
          setParseError("This file doesn't look like a valid CSV — no rows were found.");
          return;
        }
        const rows = results.data;
        setParsed({ headers, rows });
        setMapping(autoDetectMapping(headers));
        setStepIndex(1);
      },
      error: () => setParseError("Could not read this file. Please check it's a valid CSV."),
    });
  }, []);

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function goToMappingSummary() {
    if (!parsed) return;
    const result = validateRows(parsed.rows, mapping);
    setSummary(result);
    setStepIndex(3);
  }

  async function startImport() {
    if (!summary) return;
    setImporting(true);
    setImportProgress(0);

    const importable = summary.rows.filter((r) => r.valid && !r.duplicate).map((r) => r.mapped);
    const batches = chunk(importable, CHUNK_SIZE);
    let inserted = 0;
    let skipped = 0;

    for (let i = 0; i < batches.length; i++) {
      try {
        const res = await fetch("/api/leads/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ campaignId, rows: batches[i] }),
        });
        const json = await res.json();
        if (res.ok) {
          inserted += json.inserted ?? 0;
          skipped += json.skipped ?? 0;
        } else {
          skipped += batches[i].length;
        }
      } catch {
        skipped += batches[i].length;
      }
      setImportProgress(Math.round(((i + 1) / batches.length) * 100));
    }

    setImportResult({ inserted, skipped });
    setImporting(false);
    router.refresh();
  }

  const requiredMapped = mapping.phone !== undefined;

  return (
    <div className="space-y-6">
      <ImportStepper steps={STEPS} currentIndex={stepIndex} />

      {stepIndex === 0 && (
        <Card className="p-8">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={onDrop}
            className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-14 text-center transition-colors ${
              dragActive ? "border-[var(--primary)] bg-[var(--primary-subtle)]" : "border-[var(--border-strong)]"
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary-subtle)]">
              <UploadCloud className="h-5 w-5 text-[var(--primary)]" />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--foreground)]">Drag & drop your CSV file here</p>
              <p className="mt-1 text-[13px] text-[var(--muted)]">or</p>
            </div>
            <Button onClick={() => fileInputRef.current?.click()}>Choose CSV file</Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
            />
            {parseError && (
              <p className="flex items-center gap-1.5 text-[13px] text-[var(--danger)]">
                <AlertCircle className="h-3.5 w-3.5" /> {parseError}
              </p>
            )}
          </div>
          <p className="mt-4 text-center text-[12.5px] text-[var(--muted-foreground)]">
            Expected columns: First Name, Last Name, Company, Phone, Email, Website, Notes — column names don&rsquo;t
            need to match exactly, you&rsquo;ll map them next.
          </p>
        </Card>
      )}

      {stepIndex === 1 && parsed && (
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--muted)]" />
            <p className="text-sm font-medium text-[var(--foreground)]">
              {parsed.rows.length} rows detected · {parsed.headers.length} columns
            </p>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[12px] text-[var(--muted)]">
                  {parsed.headers.map((h) => (
                    <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {parsed.rows.slice(0, 6).map((row, i) => (
                  <tr key={i}>
                    {parsed.headers.map((h) => (
                      <td key={h} className="whitespace-nowrap px-3 py-2 text-[var(--muted)]">
                        {row[h] || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex justify-between">
            <Button variant="secondary" onClick={() => setStepIndex(0)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStepIndex(2)}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {stepIndex === 2 && parsed && (
        <Card className="p-6">
          <p className="mb-4 text-sm text-[var(--muted)]">Match each lead field to a column from your CSV.</p>
          <div className="space-y-3">
            {CSV_TARGET_FIELDS.map((field) => (
              <div
                key={field.key}
                className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg border border-[var(--border)] p-3"
              >
                <div>
                  <p className="text-[13.5px] font-medium text-[var(--foreground)]">
                    {field.label}
                    {field.required && <span className="ml-1 text-[var(--danger)]">*</span>}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                <Select
                  value={mapping[field.key] ?? ""}
                  onChange={(e) =>
                    setMapping((prev) => ({
                      ...prev,
                      [field.key]: e.target.value || undefined,
                    }))
                  }
                >
                  <option value="">Don&rsquo;t import</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
          {!requiredMapped && (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-[var(--danger)]">
              <AlertCircle className="h-3.5 w-3.5" /> Phone must be mapped to continue.
            </p>
          )}
          <div className="mt-5 flex justify-between">
            <Button variant="secondary" onClick={() => setStepIndex(1)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={goToMappingSummary} disabled={!requiredMapped}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {stepIndex === 3 && summary && (
        <Card className="p-6">
          {!importResult ? (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryStat label="Total rows" value={summary.totalRows} icon={FileText} tone="default" />
                <SummaryStat label="Valid leads" value={summary.validCount} icon={CheckCircle2} tone="success" />
                <SummaryStat label="Invalid" value={summary.invalidCount} icon={XCircle} tone="danger" />
                <SummaryStat label="Duplicates" value={summary.duplicateCount} icon={Copy} tone="warning" />
              </div>

              {importing ? (
                <div className="mt-6 space-y-2">
                  <p className="text-[13px] font-medium text-[var(--foreground)]">Importing leads...</p>
                  <Progress value={importProgress} />
                  <p className="text-[12.5px] text-[var(--muted)]">{importProgress}%</p>
                </div>
              ) : (
                <div className="mt-6 flex justify-between">
                  <Button variant="secondary" onClick={() => setStepIndex(2)}>
                    <ArrowLeft className="h-4 w-4" /> Back
                  </Button>
                  <Button onClick={startImport} disabled={summary.validCount === 0}>
                    Import {summary.validCount} lead{summary.validCount === 1 ? "" : "s"}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success-subtle)]">
                <CheckCircle2 className="h-7 w-7 text-[var(--success)]" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-[var(--foreground)]">Import complete</h2>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                {importResult.inserted} lead{importResult.inserted === 1 ? "" : "s"} added to{" "}
                <span className="font-medium text-[var(--foreground)]">{campaignName}</span>
                {importResult.skipped > 0 ? ` · ${importResult.skipped} skipped as duplicates` : ""}
              </p>
              <div className="mt-6 flex items-center gap-2">
                <Button variant="secondary" asChild>
                  <Link href={`/campaigns/${campaignId}`}>View campaign</Link>
                </Button>
                <Button asChild>
                  <Link href={`/campaigns/${campaignId}/dialer`}>
                    <PhoneCall className="h-4 w-4" />
                    Start Dialer
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function SummaryStat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof FileText;
  tone: "default" | "success" | "danger" | "warning";
}) {
  const toneClass = {
    default: "bg-[var(--surface-subtle)] text-[var(--foreground)]",
    success: "bg-[var(--success-subtle)] text-[var(--success)]",
    danger: "bg-[var(--danger-subtle)] text-[var(--danger)]",
    warning: "bg-[var(--warning-subtle)] text-[var(--warning)]",
  }[tone];

  return (
    <div className="rounded-lg border border-[var(--border)] p-4">
      <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${toneClass}`}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-xl font-semibold text-[var(--foreground)]">{value}</p>
      <p className="text-[12px] text-[var(--muted)]">{label}</p>
    </div>
  );
}
