import { saveWebsiteAction } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/auth/submit-button";
import Image from "next/image";

export default function WebsitePage() {
  return (
    <form
      action={saveWebsiteAction}
      className="flex w-80 flex-col items-center gap-4"
    >
      <Image
        src="/svgs/logo.svg"
        width={28}
        height={28}
        alt="Mirenta Logo"
        className="rounded-full"
      />
      <h2 className="text-center text-lg font-semibold">
        What is your website?
      </h2>
      <Input
        name="website_url"
        type="url"
        placeholder="https://acme.com"
        required
        className="w-full"
      />
      <SubmitButton
        pendingText="Saving..."
        className="w-full rounded-md bg-foreground py-2 text-sm font-medium text-background hover:bg-foreground/90"
      >
        Continue
      </SubmitButton>
      <p className="text-center text-xs text-muted-foreground">
        We analyze your site to understand your company and help our AI better
        assist you.
      </p>
    </form>
  );
}
