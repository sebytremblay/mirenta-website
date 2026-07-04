import { saveNameAction } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/auth/submit-button";
import Image from "next/image";

export default function NamePage() {
  return (
    <form
      action={saveNameAction}
      className="flex w-80 flex-col items-center gap-4"
    >
      <Image
        src="/svgs/logo.svg"
        width={28}
        height={28}
        alt="Mirenta Logo"
        className="rounded-full"
      />
      <h2 className="text-center text-lg font-semibold">What is your name?</h2>
      <Input
        name="full_name"
        placeholder="Alex Johnson"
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
