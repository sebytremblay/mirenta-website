import { saveCompanyAction } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/auth/submit-button";
import Image from "next/image";

export default function CompanyPage() {
  return (
    <form
      action={saveCompanyAction}
      className="flex w-80 flex-col items-center gap-4"
    >
      <Image
        src="/svgs/logo.svg"
        width={28}
        height={28}
        alt="Mirenta Logo"
        className="rounded-full"
      />
      <h2 className="text-center text-lg font-semibold">What is your Company Name?</h2>
      <Input
        name="company_name"
        placeholder="Acme Inc."
        required
        className="w-full"
      />
      <SubmitButton
        pendingText="Saving..."
        className="w-full rounded-md bg-foreground py-2 text-sm font-medium text-background hover:bg-foreground/90"
      >
        Continue
      </SubmitButton>
    </form>
  );
}
