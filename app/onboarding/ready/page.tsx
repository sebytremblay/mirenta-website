import { completeOnboardingAction } from "@/lib/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { requireAccessToken } from "@/lib/api/auth";
import { getMyProfile } from "@/lib/api/profiles";
import Image from "next/image";

export default async function ReadyPage() {
  const { accessToken } = await requireAccessToken();

  let name = "";
  try {
    const profile = await getMyProfile(accessToken);
    name = profile.full_name ?? "";
  } catch {
    name = "";
  }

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
