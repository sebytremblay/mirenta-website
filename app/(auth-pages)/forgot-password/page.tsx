import { forgotPasswordAction } from "@/lib/auth/actions"
import { FormMessage, Message } from "@/components/auth/form-message"
import { SubmitButton } from "@/components/auth/submit-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import Image from "next/image"

export default async function ForgotPassword(props: {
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

      <h2 className="mb-8 text-3xl font-bold">Reset Password</h2>

      <div className="w-[90%] max-w-md rounded-lg border border-border bg-background p-8">
        <p className="mb-6 text-center text-muted-foreground">
          {
            "Enter your email address and we'll send you a link to reset your password."
          }
        </p>

        <form action={forgotPasswordAction} className="space-y-6">
          <div>
            <Label htmlFor="email" className="mb-1 block text-sm font-medium">
              Email address
            </Label>
            <Input
              name="email"
              id="email"
              placeholder="you@example.com"
              required
              className="w-full rounded-lg border border-input px-4 py-3"
            />
          </div>

          <div>
            <SubmitButton
              formAction={forgotPasswordAction}
              pendingText="Sending..."
              className="w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Reset Password
            </SubmitButton>
          </div>

          <FormMessage message={searchParams} />
        </form>
      </div>

      <p className="mt-6 text-sm">
        <Link href="/sign-in" className="text-muted-foreground hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  )
}
