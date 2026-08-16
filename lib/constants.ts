import type { CallOutcome, LeadStatus } from "@/lib/types/database";

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "interested", label: "Interested" },
  { value: "callback", label: "Callback" },
  { value: "no_answer", label: "No Answer" },
  { value: "busy", label: "Busy" },
  { value: "not_interested", label: "Not Interested" },
  { value: "wrong_number", label: "Wrong Number" },
  { value: "sold", label: "Sold" },
  { value: "do_not_call", label: "Do Not Call" },
];

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = Object.fromEntries(
  LEAD_STATUSES.map((s) => [s.value, s.label])
) as Record<LeadStatus, string>;

// Tailwind classes keyed per status — kept deliberately restrained (no rainbow UI).
export const LEAD_STATUS_STYLE: Record<LeadStatus, string> = {
  new: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  in_progress: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",
  interested: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  callback: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  no_answer: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  busy: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  not_interested: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  wrong_number: "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300",
  sold: "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-white",
  do_not_call: "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900",
};

export const CALL_OUTCOMES: { value: CallOutcome; label: string; shortcut: string }[] = [
  { value: "interested", label: "Interested", shortcut: "1" },
  { value: "not_interested", label: "Not Interested", shortcut: "2" },
  { value: "no_answer", label: "No Answer", shortcut: "3" },
  { value: "busy", label: "Busy", shortcut: "4" },
  { value: "callback", label: "Callback", shortcut: "5" },
  { value: "wrong_number", label: "Wrong Number", shortcut: "6" },
  { value: "do_not_call", label: "Do Not Call", shortcut: "7" },
  { value: "sold", label: "Sold", shortcut: "8" },
  { value: "other", label: "Other", shortcut: "9" },
];

export const OUTCOME_TO_STATUS: Record<CallOutcome, LeadStatus> = {
  interested: "interested",
  not_interested: "not_interested",
  no_answer: "no_answer",
  busy: "busy",
  callback: "callback",
  wrong_number: "wrong_number",
  do_not_call: "do_not_call",
  sold: "sold",
  other: "in_progress",
};

export const NON_DIALABLE_STATUSES: LeadStatus[] = ["sold", "do_not_call"];

export const CSV_TARGET_FIELDS = [
  { key: "first_name", label: "First Name", required: false },
  { key: "last_name", label: "Last Name", required: false },
  { key: "company", label: "Company", required: false },
  { key: "phone", label: "Phone", required: true },
  { key: "email", label: "Email", required: false },
  { key: "website", label: "Website", required: false },
  { key: "notes", label: "Notes", required: false },
] as const;

export type CsvTargetFieldKey = (typeof CSV_TARGET_FIELDS)[number]["key"];

export const CSV_AUTO_MAP_HINTS: Record<CsvTargetFieldKey, string[]> = {
  first_name: ["first name", "firstname", "first", "fname", "given name"],
  last_name: ["last name", "lastname", "last", "lname", "surname", "family name"],
  company: ["company", "company name", "organization", "org", "business"],
  phone: ["phone", "phone number", "mobile", "cell", "telephone", "tel", "number"],
  email: ["email", "e-mail", "email address"],
  website: ["website", "url", "web", "site", "domain"],
  notes: ["notes", "note", "comment", "comments", "remarks"],
};
