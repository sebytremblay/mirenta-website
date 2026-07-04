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

  // ── Database row types ────────────────────────────────────────

  interface IProfile extends Timestamps {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    onboarding_completed: boolean;
  }

  type OrgRole = "owner" | "admin" | "member";

  interface IOrganization extends Timestamps {
    id: string;
    name: string;
    slug: string;
    website_url: string | null;
  }

  interface IOrganizationMember extends Timestamps {
    org_id: string;
    user_id: string;
    role: OrgRole;
  }

  interface IKnowledge extends Timestamps {
    id: string;
    org_id: string;
    name: string;
    content: string;
  }

  interface IContact extends Timestamps {
    id: string;
    org_id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    first_seen_at: string | null;
    last_seen_at: string | null;
    opted_out_at: string | null;
  }

  type ConversationStatus =
    | "active"
    | "paused"
    | "booked"
    | "opted_out"
    | "handed_off"
    | "stale";
  type ConversationChannel = "sms" | "voice";

  interface IConversation extends Timestamps {
    id: string;
    org_id: string;
    contact_id: string;
    goal: string | null;
    status: ConversationStatus;
    last_channel: ConversationChannel | null;
    next_scheduled_action_at: string | null;
  }

  type MessageSenderType = "agent" | "contact";

  interface IMessage {
    id: string;
    conversation_id: string;
    sender_type: MessageSenderType;
    body: string;
    status: string | null;
    provider_id: string | null;
    created_at: string;
  }

  type CallDirection = "inbound" | "outbound";

  interface ICallSession {
    id: string;
    conversation_id: string;
    direction: CallDirection;
    duration_seconds: number | null;
    recording_url: string | null;
    provider_id: string | null;
    created_at: string;
  }

  type CallTranscriptSpeaker = "agent" | "contact";

  interface ICallTranscript {
    id: string;
    call_session_id: string;
    speaker: CallTranscriptSpeaker;
    utterance: string;
    turn_index: number;
    created_at: string;
  }

  type AppointmentStatus =
    | "booked"
    | "kept"
    | "no_show"
    | "cancelled"
    | "rescheduled";

  interface IAppointment extends Timestamps {
    id: string;
    org_id: string;
    conversation_id: string | null;
    contact_id: string;
    starts_at: string;
    status: AppointmentStatus;
  }

  // Row shape of the `conversation_timeline` view
  interface IConversationTimelineEntry {
    conversation_id: string;
    channel: ConversationChannel;
    speaker: string;
    content: string;
    occurred_at: string;
  }
}
