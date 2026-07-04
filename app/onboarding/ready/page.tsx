import { completeOnboardingAction } from "@/lib/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import Image from "next/image";

export default async function ReadyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", user!.id)
    .single();

  const name = profile?.full_name ?? "";

  return (
    <form
      action={completeOnboardingAction}
      className="flex w-80 flex-col items-center gap-4"
    >
      <Image
        src="/svgs/logo.svg"
        width={28}
        height={28}
        alt="Mirenta Logo"
        className="rounded-full"
      />
      <h2 className="text-center text-lg font-semibold">Your account is ready{name ? `, ${name}` : ""}!</h2>
      <SubmitButton
        pendingText="Loading..."
        className="w-full rounded-md bg-foreground py-2 text-sm font-medium text-background hover:bg-foreground/90"
      >
        Continue
      </SubmitButton>
    </form>
  );
}
