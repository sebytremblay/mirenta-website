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
import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { getContactDisplayName } from "@/lib/contacts/format";
import { ContactHeader } from "@/components/contacts/contact-header";
import { ContactDetailsCard } from "@/components/contacts/contact-details-card";
import { ContactTimeline } from "@/components/contacts/contact-timeline";

export default async function ContactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { id } = await params;
  const { data: contact } = await supabase
    .from("contacts")
    .select("*")
    .eq("id", id)
    .single<models.IContact>();

  if (!contact) notFound();

  const name = getContactDisplayName(contact);

  const { data: conversations } = await supabase
    .from("conversations")
    .select("id")
    .eq("contact_id", id);

  const conversationIds = (conversations ?? []).map((c) => c.id);

  let timeline: models.IConversationTimelineEntry[] = [];
  if (conversationIds.length > 0) {
    const { data } = await supabase
      .from("conversation_timeline")
      .select("*")
      .in("conversation_id", conversationIds)
      .order("occurred_at", { ascending: true });
    timeline = data ?? [];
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
