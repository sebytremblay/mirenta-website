import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shared/app-sidebar";
import { requireAccessToken } from "@/lib/api/auth";
import { listOrganizations } from "@/lib/api/organizations";
import { getMyProfile } from "@/lib/api/profiles";
import { getGoogleStatus } from "@/lib/api/integrations";
import { connectGoogleAction } from "@/lib/integrations/actions";
import { formatPhone } from "@/lib/utils";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/auth/submit-button";

function SettingsRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right">{value}</span>
    </div>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string }>;
}) {
  const { accessToken } = await requireAccessToken();
  const [orgs, profile, params] = await Promise.all([
    listOrganizations(accessToken),
    getMyProfile(accessToken),
    searchParams,
  ]);
  const org = orgs[0];
  if (!org) redirect("/onboarding/name");

  let googleConnection: models.IGoogleConnection | null = null;
  try {
    googleConnection = await getGoogleStatus(accessToken, org.id);
  } catch {
    googleConnection = null;
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 h-4 shrink-0 mt-1.5"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbPage>Settings</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Phone Number</CardTitle>
                <CardDescription>
                  The phone number assigned to this AI agent for inbound and
                  outbound calls/messages.
                </CardDescription>
                <CardAction>
                  <Input
                    readOnly
                    value={org.phone ? formatPhone(org.phone) : ""}
                    placeholder="No phone assigned"
                    className="w-48 bg-background"
                  />
                </CardAction>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Organization</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border pt-0">
                <SettingsRow label="Organization Name" value={org.name} />
                <SettingsRow
                  label="Website"
                  value={org.website_url ?? "—"}
                />
                <SettingsRow label="Timezone" value={org.timezone} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Integrations</CardTitle>
                <CardDescription>
                  Connect external accounts to enhance your agent capabilities.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {params.google === "connected" && (
                  <p className="mb-4 text-sm text-green-600">
                    Google account connected successfully.
                  </p>
                )}
                {params.google === "error" && (
                  <p className="mb-4 text-sm text-red-600">
                    Failed to connect Google account. Please try again.
                  </p>
                )}
                {googleConnection?.connected ? (
                  <div className="flex items-center justify-between gap-4 py-3">
                    <span className="text-sm text-muted-foreground">
                      Google Calendar
                    </span>
                    <span className="text-sm font-medium text-right">
                      {googleConnection.google_email}
                    </span>
                  </div>
                ) : (
                  <form action={connectGoogleAction}>
                    <SubmitButton
                      pendingText="Connecting..."
                      className="w-full rounded-md bg-foreground py-2 text-sm font-medium text-background hover:bg-foreground/90"
                    >
                      Connect Google Account
                    </SubmitButton>
                  </form>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Profile</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border pt-0">
                <SettingsRow
                  label="Full Name"
                  value={profile.full_name ?? "—"}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  If you need help editing, deleting, adding a new member, or
                  just general support with the product, please email us at{" "}
                  <a
                    href="mailto:alexander@mirenta.ai"
                    className="underline text-foreground hover:text-primary"
                  >
                    alexander@mirenta.ai
                  </a>{" "}
                  and we will get back to you as soon as possible.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
