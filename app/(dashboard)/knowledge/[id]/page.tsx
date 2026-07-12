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
import { EditKnowledgeForm } from "@/components/knowledge/edit-knowledge-form";
import { formatDate } from "@/lib/utils";
import { requireAccessToken } from "@/lib/api/auth";
import { getKnowledge } from "@/lib/api/knowledge";
import { getPrimaryOrgId } from "@/lib/api/org";
import { ApiError } from "@/lib/api/client";

export default async function KnowledgeEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { accessToken } = await requireAccessToken();
  const orgId = await getPrimaryOrgId(accessToken);
  if (!orgId) redirect("/onboarding/name");

  const { id } = await params;

  let entry: models.IKnowledge;
  try {
    entry = await getKnowledge(accessToken, orgId, id);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.message.includes("not found"))
    ) {
      notFound();
    }
    if (error instanceof Error && error.message.includes("not found")) {
      notFound();
    }
    throw error;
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
                  <BreadcrumbLink href="/knowledge">Knowledge</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{entry.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
          <span className="text-xs text-muted-foreground">
            Updated {formatDate(entry.updated_at)}
          </span>
          <div className="rounded-2xl border border-border bg-card p-6">
            <EditKnowledgeForm entry={entry} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
