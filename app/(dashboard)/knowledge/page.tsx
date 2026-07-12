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
import { NewArticleDialog } from "@/components/knowledge/new-article-dialog";
import { KnowledgeTable } from "@/components/knowledge/knowledge-table";
import { requireAccessToken } from "@/lib/api/auth";
import { listKnowledge } from "@/lib/api/knowledge";
import { getPrimaryOrgId } from "@/lib/api/org";

export default async function KnowledgePage() {
  const { accessToken } = await requireAccessToken();
  const orgId = await getPrimaryOrgId(accessToken);
  if (!orgId) redirect("/onboarding/name");

  const entries = await listKnowledge(accessToken, orgId);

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
                  <BreadcrumbPage>Knowledge</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <NewArticleDialog />
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4">
          <KnowledgeTable entries={entries} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
