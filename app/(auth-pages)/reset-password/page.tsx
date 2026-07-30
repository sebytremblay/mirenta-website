import { updatePasswordAction } from "@/lib/auth/actions"
import { FormMessage, Message } from "@/components/auth/form-message"
import { SubmitButton } from "@/components/auth/submit-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"

export default async function ResetPassword(props: {
  searchParams: Promise<Message>
}) {
  const searchParams = await props.searchParams

  return (
    <div className="mx-auto flex h-screen w-screen flex-col items-center justify-center gap-[20px]">
      {/* App Logo */}
      <Image
        src="/svgs/logo.svg"
        width={30}
        height={30}
        alt="Mirenta Logo"
        className="rounded-full"
      />

      <h2 className="mb-8 text-3xl font-bold">Set a new password</h2>

      <div className="w-[90%] max-w-md rounded-lg border border-border bg-background p-8">
        <p className="mb-6 text-center text-muted-foreground">
          Choose a new password for your account.
        </p>

        <form action={updatePasswordAction} className="space-y-6">
          <div>
            <Label
              htmlFor="password"
              className="mb-1 block text-sm font-medium"
            >
              New password
            </Label>
            <Input
              type="password"
              id="password"
              name="password"
              placeholder="••••••••"
              required
              minLength={8}
              className="w-full rounded-lg border border-input px-4 py-3"
            />
          </div>

          <div>
            <Label
              htmlFor="confirmPassword"
              className="mb-1 block text-sm font-medium"
            >
              Confirm new password
            </Label>
            <Input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              placeholder="••••••••"
              required
              minLength={8}
              className="w-full rounded-lg border border-input px-4 py-3"
            />
          </div>

          <div>
            <SubmitButton
              formAction={updatePasswordAction}
              pendingText="Updating..."
              className="w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Update password
            </SubmitButton>
          </div>

          <FormMessage message={searchParams} />
        </form>
      </div>
    </div>
  )
}
