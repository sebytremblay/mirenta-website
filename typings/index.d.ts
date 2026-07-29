declare namespace models {
  // ── Shared primitives ─────────────────────────────────────────

  type Timestamps = {
    created_at: string;
    updated_at: string;
  };

  type SoftDelete = {
    deleted_at: string | null;
  };

  type Json = Record<string, unknown>;

  // ── Enums (public.*) ──────────────────────────────────────────

  type OrgRole = "owner" | "admin" | "member";

  type MessageRole = "system" | "user" | "assistant" | "tool";

  type MessageStatus =
    | "pending"
    | "streaming"
    | "complete"
    | "error"
    | "cancelled";

  type Visibility = "private" | "organization" | "public";

  type ArticleStatus = "draft" | "published" | "archived";

  // ── Message content parts (messages.content JSONB) ────────────

  type MessagePartType = "text" | "image" | "tool_call" | "tool_result";

  interface IMessageTextPart {
    type: "text";
    text: string;
  }

  interface IMessageImagePart {
    type: "image";
    url: string;
  }

  interface IMessageToolCallPart {
    type: "tool_call";
    name: string;
    arguments: Json;
    tool_call_id?: string | null;
  }

  interface IMessageToolResultPart {
    type: "tool_result";
    tool_call_id: string;
    /** Created row object on success; error string on failure. */
    output: Json | string;
  }

  type MessagePart =
    | IMessageTextPart
    | IMessageImagePart
    | IMessageToolCallPart
    | IMessageToolResultPart;

  // ── List item schema fields (lists.item_schema JSONB) ─────────

  type ListFieldType = "text" | "number" | "boolean" | "date" | "select";

  interface IListFieldSchema {
    key: string;
    label: string;
    type: ListFieldType;
    required?: boolean;
  }

  // ── Identity & tenancy ────────────────────────────────────────

  // profiles
  interface IProfile extends Timestamps {
    id: string;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
    job_title: string | null;
    timezone: string;
    preferences: Json;
    last_seen_at: string | null;
  }

  // organizations
  interface IOrganization extends Timestamps, SoftDelete {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    website_url: string | null;
    default_model: string;
    system_prompt: string | null;
    settings: Json;
    created_by: string | null;
  }

  // organization_members
  interface IOrganizationMember extends Timestamps, SoftDelete {
    id: string;
    organization_id: string;
    user_id: string;
    role: OrgRole;
    team: string | null;
    joined_at: string;
  }

  // ── Chat ──────────────────────────────────────────────────────

  // conversations
  interface IConversation extends Timestamps, SoftDelete {
    id: string;
    organization_id: string;
    user_id: string;
    title: string;
    title_is_auto: boolean;
    model: string;
    system_prompt: string | null;
    temperature: number;
    max_output_tokens: number | null;
    visibility: Visibility;
    share_token: string | null;
    current_leaf_message_id: string | null;
    is_pinned: boolean;
    is_archived: boolean;
    message_count: number;
    last_message_at: string | null;
    metadata: Json;
  }

  // messages
  interface IMessage extends Timestamps, SoftDelete {
    id: string;
    conversation_id: string;
    organization_id: string;
    parent_message_id: string | null;
    role: MessageRole;
    author_id: string | null;
    content: MessagePart[];
    text_content: string | null;
    status: MessageStatus;
    error: Json | null;
    model: string | null;
    finish_reason: string | null;
    prompt_tokens: number | null;
    completion_tokens: number | null;
    total_tokens: number;
    latency_ms: number | null;
    metadata: Json;
  }

  // ── Lists ─────────────────────────────────────────────────────

  // lists
  interface IList extends Timestamps, SoftDelete {
    id: string;
    organization_id: string;
    user_id: string;
    name: string;
    description: string | null;
    kind: string;
    icon: string | null;
    item_schema: IListFieldSchema[];
    visibility: Visibility;
    item_count: number;
    metadata: Json;
  }

  // list_items
  interface IListItem extends Timestamps, SoftDelete {
    id: string;
    list_id: string;
    organization_id: string;
    position: number;
    title: string | null;
    notes: string | null;
    data: Json;
    entity_type: string | null;
    entity_id: string | null;
    source_message_id: string | null;
    is_completed: boolean;
    created_by: string | null;
  }

  // ── Knowledge ─────────────────────────────────────────────────

  // knowledge_articles
  interface IKnowledgeArticle extends Timestamps, SoftDelete {
    id: string;
    organization_id: string;
    title: string;
    slug: string;
    summary: string | null;
    body: string;
    tags: string[];
    status: ArticleStatus;
    visibility: Visibility;
    source_url: string | null;
    author_id: string | null;
    published_at: string | null;
    expires_at: string | null;
    view_count: number;
    metadata: Json;
  }

  /** Return shape of public.search_knowledge_articles(). */
  interface IKnowledgeSearchResult {
    id: string;
    title: string;
    summary: string | null;
    rank: number;
  }
}
