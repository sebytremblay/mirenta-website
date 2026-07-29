import { signUpAction } from "@/lib/auth/actions"
import { FormMessage, Message } from "@/components/auth/form-message"
import { SubmitButton } from "@/components/auth/submit-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import Image from "next/image"

export default async function Signup(props: {
  searchParams: Promise<Message & { website?: string }>
}) {
  const searchParams = await props.searchParams
  const website = searchParams.website
  if ("message" in searchParams) {
    return (
      <div className="flex h-screen w-full flex-1 items-center justify-center gap-2 p-4 sm:max-w-md">
        <FormMessage message={searchParams} />
      </div>
    )
  }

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

      <h2 className="mb-8 text-2xl font-bold">Create Account</h2>

      <div className="w-[90%] max-w-md rounded-lg border border-border bg-background p-8">
        {/* Social Sign-in Button */}
        {/* <button
          type="button"
          className="flex items-center justify-center w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2 rounded-lg mb-6"
        >
          <Image
            width={20}
            height={20}
            src="/svgs/google-logo.svg"
            alt="Google Logo"
            className="w-5 h-5 mr-2"
          />
          Continue with Google
        </button>

        <OrDivider /> */}

        <form action={signUpAction} className="space-y-6">
          {website && <input type="hidden" name="website" value={website} />}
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
            <Label
              htmlFor="password"
              className="mb-1 block text-sm font-medium"
            >
              Password
            </Label>
            <Input
              type="password"
              id="password"
              name="password"
              placeholder="••••••••"
              minLength={6}
              required
              className="w-full rounded-lg border border-input px-4 py-3"
            />
          </div>

          <div>
            <SubmitButton
              formAction={signUpAction}
              pendingText="Signing up..."
              className="w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Sign up
            </SubmitButton>
          </div>

          <FormMessage message={searchParams} />
        </form>

        <div className="mt-4 text-center">
          <Link
            className="text-sm text-muted-foreground hover:underline"
            href="/sign-in"
          >
            Already have an account? Sign In
          </Link>
        </div>
      </div>

      <p className="mt-6 text-sm opacity-0">Forgot Password?</p>
    </div>
  )
}
