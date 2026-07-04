import { signInAction } from "@/lib/auth/actions"
import { FormMessage, Message } from "@/components/auth/form-message"
import { SubmitButton } from "@/components/auth/submit-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import Image from "next/image"

export default async function Login(props: { searchParams: Promise<Message> }) {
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

      <h2 className="mb-8 text-2xl font-bold">Welcome Back!</h2>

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

        <form action={signInAction} className="space-y-6">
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
              required
              className="w-full rounded-lg border border-input px-4 py-3"
            />
          </div>

          <div>
            <SubmitButton
              formAction={signInAction}
              pendingText="Signing In..."
              className="w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Sign in
            </SubmitButton>
          </div>

          <FormMessage message={searchParams} />
        </form>

        <div className="mt-4 text-center">
          <Link
            className="text-sm text-muted-foreground hover:underline"
            href="/sign-up"
          >
            {"Don't have an account? Sign Up"}
          </Link>
        </div>
      </div>

      <p className="mt-6 text-sm">
        <Link
          href="/forgot-password"
          className="text-muted-foreground hover:underline"
        >
          Forgot Password?
        </Link>
      </p>
    </div>
  )
}
