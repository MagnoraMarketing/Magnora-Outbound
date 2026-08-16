export type LeadStatus =
  | "new"
  | "in_progress"
  | "interested"
  | "callback"
  | "no_answer"
  | "busy"
  | "not_interested"
  | "wrong_number"
  | "sold"
  | "do_not_call";

export type CallOutcome =
  | "interested"
  | "not_interested"
  | "no_answer"
  | "busy"
  | "wrong_number"
  | "callback"
  | "sold"
  | "do_not_call"
  | "other";

export type CallStatus =
  | "queued"
  | "initiated"
  | "ringing"
  | "in-progress"
  | "completed"
  | "busy"
  | "failed"
  | "no-answer"
  | "canceled";

export type ActivityType =
  | "call"
  | "status_change"
  | "note"
  | "callback_scheduled"
  | "callback_completed"
  | "lead_imported"
  | "lead_created";

export type PhoneNumberStatus = "pending" | "active" | "failed";

export type AmdMode = "disabled" | "detect" | "premium";

export interface Profile {
  id: string;
  user_id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  telnyx_phone_number: string | null;
  amd_mode: AmdMode;
  caller_id_name: string | null;
  default_campaign_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PhoneNumber {
  id: string;
  user_id: string;
  phone_number: string;
  telnyx_phone_number_id: string | null;
  telnyx_order_id: string | null;
  connection_id: string | null;
  status: PhoneNumberStatus;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignWithStats extends Campaign {
  lead_count: number;
  calls_completed: number;
  remaining_leads: number;
}

export interface Lead {
  id: string;
  campaign_id: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  phone: string;
  email: string | null;
  website: string | null;
  status: LeadStatus;
  notes: string | null;
  locked_by: string | null;
  locked_at: string | null;
  last_called_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadWithCampaign extends Lead {
  campaign?: Pick<Campaign, "id" | "name"> | null;
  next_callback?: string | null;
}

export interface Call {
  id: string;
  lead_id: string;
  campaign_id: string;
  user_id: string;
  phone_number: string;
  telnyx_call_control_id: string | null;
  telnyx_leg_call_control_id: string | null;
  status: CallStatus;
  outcome: CallOutcome | null;
  duration: number | null;
  notes: string | null;
  started_at: string | null;
  answered_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export interface Callback {
  id: string;
  lead_id: string;
  campaign_id: string;
  user_id: string;
  scheduled_at: string;
  note: string | null;
  completed: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  lead_id: string;
  user_id: string;
  type: ActivityType;
  description: string;
  created_at: string;
}
