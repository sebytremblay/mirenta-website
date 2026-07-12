import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shared/app-sidebar";
import { redirect, notFound } from "next/navigation";
import { getContactDisplayName } from "@/lib/contacts/format";
import { ContactHeader } from "@/components/contacts/contact-header";
import { ContactDetailsCard } from "@/components/contacts/contact-details-card";
import { ContactTimeline } from "@/components/contacts/contact-timeline";
import { requireAccessToken } from "@/lib/api/auth";
import { getContact, getContactTimeline } from "@/lib/api/contacts";
import { getPrimaryOrgId } from "@/lib/api/org";
import { ApiError } from "@/lib/api/client";

export default async function ContactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { accessToken } = await requireAccessToken();
  const orgId = await getPrimaryOrgId(accessToken);
  if (!orgId) redirect("/onboarding/name");

  const { id } = await params;

  let contact: models.IContact;
  let timeline: models.ITimelineEntry[] = [];

  try {
    contact = await getContact(accessToken, orgId, id);
    timeline = await getContactTimeline(accessToken, orgId, id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const name = getContactDisplayName(contact);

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
                  <BreadcrumbLink href="/contacts">Contacts</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{name}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-6">
          <ContactHeader contact={contact} name={name} />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <ContactDetailsCard contact={contact} />
            <ContactTimeline entries={timeline} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
