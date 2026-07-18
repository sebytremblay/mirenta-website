declare namespace models {
  // ── UI / Component types ──────────────────────────────────────

  interface IFeatureProps {
    image: string;
    title: string;
    description: string;
  }

  // ── Shared primitives ─────────────────────────────────────────

  type Timestamps = {
    created_at: string;
    updated_at: string;
  };

  type Channel = "sms" | "email" | "voice" | "webhook" | "portal";

  type MessageRole = "ai" | "human";

  /** A single turn in a transcript or messaging thread. */
  interface IMessage {
    role: MessageRole;
    content: string;
  }

  // ── Database / API row types ──────────────────────────────────

  // 0002_profiles
  interface IProfile extends Timestamps {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    onboarding_completed: boolean;
  }

  // 0001_organizations
  type OrgRole = "owner" | "admin" | "member";

  interface IOrganization extends Timestamps {
    id: string;
    name: string;
    slug: string;
    website_url: string | null;
    phone: string | null;
    timezone: string;
  }

  interface IOrganizationMember extends Timestamps {
    org_id: string;
    user_id: string;
    role: OrgRole;
  }

  // 0009_knowledge
  type KnowledgeKind =
    | "general"
    | "booking"
    | "hours"
    | "services"
    | "faq"
    | "policy";

  interface IKnowledge extends Timestamps {
    id: string;
    org_id: string;
    kind: KnowledgeKind;
    title: string;
    content: string;
    metadata: Record<string, unknown>;
    is_active: boolean;
  }

  // 0003_contacts
  type ContactStatus = "active" | "paused" | "archived" | "dnc";

  interface IContact extends Timestamps {
    id: string;
    org_id: string;
    external_id: string | null;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    email: string | null;
    timezone: string;
    status: ContactStatus;
    attributes: Record<string, unknown>;
  }

  interface IContactState {
    contact_id: string;
    org_id: string;
    current_state: string;
    goal: string | null;
    temporal_workflow_id: string | null;
    last_contacted_at: string | null;
    contact_attempts: number;
    attempts_window_start: string | null;
    next_task_at: string | null;
    memory_summary: string | null;
    data: Record<string, unknown>;
    updated_at: string;
  }

  interface IConsent {
    id: string;
    org_id: string;
    contact_id: string;
    channel: Channel;
    granted: boolean;
    source: string;
    note: string | null;
    occurred_at: string;
    created_at: string;
  }

  /** Latest consent decision per contact/channel (`current_consent` view). */
  interface ICurrentConsent {
    contact_id: string;
    channel: Channel;
    granted: boolean;
    source: string;
    occurred_at: string;
  }

  // 0004_signals
  type SignalType =
    | "webhook"
    | "inbound_call"
    | "inbound_sms"
    | "inbound_email"
    | "portal_event"
    | "interaction_result"
    | "manual";

  type SignalStatus =
    | "received"
    | "delivered"
    | "processed"
    | "ignored"
    | "failed";

  interface ISignal {
    id: string;
    org_id: string;
    contact_id: string | null;
    type: SignalType;
    channel: Channel | null;
    source: string | null;
    dedup_key: string | null;
    payload: Record<string, unknown>;
    raw_payload: Record<string, unknown> | null;
    status: SignalStatus;
    error: string | null;
    received_at: string;
    delivered_at: string | null;
    processed_at: string | null;
  }

  // 0005_tasks
  type TaskType = "call" | "sms" | "email" | "webhook" | "api_call";

  type TaskStatus =
    | "scheduled"
    | "running"
    | "completed"
    | "failed"
    | "canceled"
    | "skipped_guardrail";

  interface ITask extends Timestamps {
    id: string;
    org_id: string;
    contact_id: string;
    caused_by_signal_id: string | null;
    type: TaskType;
    status: TaskStatus;
    idempotency_key: string;
    scheduled_for: string;
    payload: Record<string, unknown>;
    guardrail_result: Record<string, unknown> | null;
    attempts: number;
    max_attempts: number;
    temporal_workflow_id: string | null;
    temporal_run_id: string | null;
    error: string | null;
    started_at: string | null;
    completed_at: string | null;
  }

  // 0006_interactions
  type InteractionDirection = "outbound" | "inbound";

  type InteractionOutcome =
    | "goal_achieved"
    | "progressed"
    | "no_answer"
    | "voicemail"
    | "declined"
    | "opt_out"
    | "handoff_human"
    | "error";

  interface IInteraction {
    id: string;
    org_id: string;
    contact_id: string;
    task_id: string | null;
    channel: Channel;
    direction: InteractionDirection;
    agent_graph: string | null;
    transcript: unknown[];
    summary: string | null;
    outcome: InteractionOutcome | null;
    outcome_data: Record<string, unknown>;
    guardrail_flags: unknown[];
    provider_ref: string | null;
    recording_url: string | null;
    input_tokens: number | null;
    output_tokens: number | null;
    cost_usd: number | null;
    result_signal_id: string | null;
    started_at: string;
    ended_at: string | null;
    created_at: string;
  }

  /** Contact timeline convenience view (`contact_timeline`). */
  type TimelineEntryKind = "signal" | "task" | "interaction";

  interface ITimelineEntry {
    contact_id: string;
    kind: TimelineEntryKind;
    id: string;
    occurred_at: string;
    label: string;
    data: Record<string, unknown>;
  }

  // ── Integrations ──────────────────────────────────────────────
  // Migrated from backend schema (0021_google_credentials)

  /** Google Calendar OAuth connection status for an organization. */
  interface IGoogleConnection {
    connected: boolean;
    google_email: string | null;
  }
}
