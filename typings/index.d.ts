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

  type CtaType = "shop_now" | "book_now" | "sign_up" | "learn_more";
  type ImageOrientation = "portrait" | "landscape";
  type ConversationRole = "user" | "assistant";

  interface IConversationMessage {
    role: ConversationRole;
    content: string;
  }

  interface ICompetitorAd extends Timestamps {
    id: string;
    advertiser_name: string;
    favicon_url: string | null;
    headline: string;
    description: string | null;
    image_url: string | null;
    image_orientation: ImageOrientation | null;
    cta_text: string | null;
    cta_type: CtaType | null;
    landing_page_url: string | null;
    price: number | null;
    currency_code: string | null;
    rating: number | null;
    category: string | null;
    language: string;
    first_seen_at: string;
    last_seen_at: string;
    is_active: boolean;
    conversation_context: IConversationMessage[] | null;
  }
}
