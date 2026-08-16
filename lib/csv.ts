import { isValidEmail, isValidPhone, normalizePhone } from "@/lib/utils";
import { CSV_AUTO_MAP_HINTS, type CsvTargetFieldKey } from "@/lib/constants";

export type ColumnMapping = Partial<Record<CsvTargetFieldKey, string>>;

export interface MappedLeadInput {
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  phone: string;
  email: string | null;
  website: string | null;
  notes: string | null;
}

export interface ValidatedRow {
  rowIndex: number;
  mapped: MappedLeadInput;
  valid: boolean;
  duplicate: boolean;
  errors: string[];
}

export interface ValidationSummary {
  rows: ValidatedRow[];
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
}

export function autoDetectMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const normalizedHeaders = headers.map((h) => h.trim().toLowerCase());

  (Object.keys(CSV_AUTO_MAP_HINTS) as CsvTargetFieldKey[]).forEach((field) => {
    const hints = CSV_AUTO_MAP_HINTS[field];
    const idx = normalizedHeaders.findIndex((h) => hints.includes(h));
    if (idx !== -1) mapping[field] = headers[idx];
  });

  return mapping;
}

function clean(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function validateRows(
  rows: Record<string, string>[],
  mapping: ColumnMapping
): ValidationSummary {
  const seenPhones = new Set<string>();
  const validated: ValidatedRow[] = rows.map((raw, rowIndex) => {
    const errors: string[] = [];

    const phoneRaw = mapping.phone ? raw[mapping.phone] : "";
    const phone = phoneRaw ? normalizePhone(phoneRaw.trim()) : "";
    const email = mapping.email ? clean(raw[mapping.email]) : null;

    if (!phone) errors.push("Missing phone number");
    else if (!isValidPhone(phone)) errors.push("Invalid phone number");

    if (email && !isValidEmail(email)) errors.push("Invalid email address");

    const mapped: MappedLeadInput = {
      first_name: mapping.first_name ? clean(raw[mapping.first_name]) : null,
      last_name: mapping.last_name ? clean(raw[mapping.last_name]) : null,
      company: mapping.company ? clean(raw[mapping.company]) : null,
      phone,
      email,
      website: mapping.website ? clean(raw[mapping.website]) : null,
      notes: mapping.notes ? clean(raw[mapping.notes]) : null,
    };

    let duplicate = false;
    if (phone) {
      if (seenPhones.has(phone)) duplicate = true;
      else seenPhones.add(phone);
    }

    return { rowIndex, mapped, valid: errors.length === 0, duplicate, errors };
  });

  const validCount = validated.filter((r) => r.valid && !r.duplicate).length;
  const invalidCount = validated.filter((r) => !r.valid).length;
  const duplicateCount = validated.filter((r) => r.valid && r.duplicate).length;

  return { rows: validated, totalRows: validated.length, validCount, invalidCount, duplicateCount };
}

export function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}
