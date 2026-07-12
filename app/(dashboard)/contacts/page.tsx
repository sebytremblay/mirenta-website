import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shared/app-sidebar";
import { redirect } from "next/navigation";
import { NewContactDialog } from "@/components/contacts/new-contact-dialog";
import { ContactsTable } from "@/components/contacts/contacts-table";
import { requireAccessToken } from "@/lib/api/auth";
import { listContacts } from "@/lib/api/contacts";
import { getPrimaryOrgId } from "@/lib/api/org";

export default async function ContactsPage() {
  const { accessToken } = await requireAccessToken();
  const orgId = await getPrimaryOrgId(accessToken);
  if (!orgId) redirect("/onboarding/name");

  const contacts = await listContacts(accessToken, orgId);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 h-4 shrink-0 mt-1.5"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbPage>Contacts</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <NewContactDialog />
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4">
          <ContactsTable contacts={contacts} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
