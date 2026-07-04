"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encodedRedirect } from "@/lib/utils";
import { getPostHogClient } from "@/lib/posthog-server";

export async function signUpAction(formData: FormData) {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    return encodedRedirect(
      "error",
      "/sign-up",
      "Email and password are required",
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return encodedRedirect("error", "/sign-up", error.message);
  }

  const posthog = getPostHogClient();
  const userId = data.user?.id ?? email;
  posthog.identify({ distinctId: userId, properties: { email } });
  posthog.capture({
    distinctId: userId,
    event: "user_signed_up",
    properties: { email },
  });
  await posthog.shutdown();

  return encodedRedirect(
    "success",
    "/sign-up",
    "Thanks for signing up! Please check your email to confirm your account.",
  );
}

export async function signInAction(formData: FormData) {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    return encodedRedirect(
      "error",
      "/sign-in",
      "Email and password are required",
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return encodedRedirect("error", "/sign-in", error.message);
  }

  const posthog = getPostHogClient();
  const userId = data.user?.id ?? email;
  posthog.identify({ distinctId: userId, properties: { email } });
  posthog.capture({
    distinctId: userId,
    event: "user_signed_in",
    properties: { email },
  });
  await posthog.shutdown();

  redirect("/home");
}

export async function forgotPasswordAction(formData: FormData) {
  const email = formData.get("email")?.toString();

  if (!email) {
    return encodedRedirect("error", "/forgot-password", "Email is required");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return encodedRedirect("error", "/forgot-password", error.message);
  }

  const posthog = getPostHogClient();
  posthog.capture({
    distinctId: email,
    event: "password_reset_requested",
    properties: { email },
  });
  await posthog.shutdown();

  return encodedRedirect(
    "success",
    "/forgot-password",
    "Check your email for a password reset link.",
  );
}

export async function saveNameAction(formData: FormData) {
  const full_name = formData.get("full_name")?.toString();
  if (!full_name)
    return encodedRedirect(
      "error",
      "/onboarding/name",
      "Please enter your name.",
    );

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ full_name })
    .eq("id", user.id);

  if (error) return encodedRedirect("error", "/onboarding/name", error.message);

  const posthog = getPostHogClient();
  posthog.capture({
    distinctId: user.id,
    event: "onboarding_name_completed",
    properties: { user_id: user.id },
  });
  await posthog.shutdown();

  redirect("/onboarding/company");
}

export async function saveCompanyAction(formData: FormData) {
  const name = formData.get("company_name")?.toString();
  if (!name)
    return encodedRedirect(
      "error",
      "/onboarding/company",
      "Please enter your company name.",
    );

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const admin = createAdminClient();

  // Check if the user already has an org from a previous (partial) onboarding attempt
  const { data: existingMembership } = await admin
    .from("organization_members")
    .select("org_id")
    .eq("user_id", user.id)
    .eq("role", "owner")
    .single();

  if (existingMembership) {
    const { error } = await admin
      .from("organizations")
      .update({ name })
      .eq("id", existingMembership.org_id);

    if (error)
      return encodedRedirect("error", "/onboarding/company", error.message);

    const posthog = getPostHogClient();
    posthog.capture({
      distinctId: user.id,
      event: "onboarding_company_completed",
      properties: { user_id: user.id },
    });
    await posthog.shutdown();

    redirect("/onboarding/website");
  }

  // No org yet — create one
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6);

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name, slug })
    .select("id")
    .single();

  if (orgError)
    return encodedRedirect("error", "/onboarding/company", orgError.message);

  const { error: memberError } = await admin
    .from("organization_members")
    .insert({ org_id: org.id, user_id: user.id, role: "owner" });

  if (memberError)
    return encodedRedirect("error", "/onboarding/company", memberError.message);

  const posthog = getPostHogClient();
  posthog.capture({
    distinctId: user.id,
    event: "onboarding_company_completed",
    properties: { user_id: user.id },
  });
  await posthog.shutdown();

  redirect("/onboarding/website");
}

export async function saveWebsiteAction(formData: FormData) {
  const website_url = formData.get("website_url")?.toString();
  if (!website_url)
    return encodedRedirect(
      "error",
      "/onboarding/website",
      "Please enter your website.",
    );

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const admin = createAdminClient();

  const { data: membership } = await admin
    .from("organization_members")
    .select("org_id")
    .eq("user_id", user.id)
    .eq("role", "owner")
    .single();

  if (!membership)
    return encodedRedirect(
      "error",
      "/onboarding/website",
      "No organization found.",
    );

  const { error } = await admin
    .from("organizations")
    .update({ website_url })
    .eq("id", membership.org_id);

  if (error)
    return encodedRedirect("error", "/onboarding/website", error.message);

  const posthog = getPostHogClient();
  posthog.capture({
    distinctId: user.id,
    event: "onboarding_website_completed",
    properties: { user_id: user.id, website_url },
  });
  await posthog.shutdown();

  redirect("/onboarding/ready");
}

export async function completeOnboardingAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", user.id);

  if (error)
    return encodedRedirect("error", "/onboarding/ready", error.message);

  await supabase.auth.updateUser({ data: { onboarding_completed: true } });

  const posthog = getPostHogClient();
  posthog.capture({
    distinctId: user.id,
    event: "onboarding_completed",
    properties: { user_id: user.id },
  });
  await posthog.shutdown();

  redirect("/home");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
