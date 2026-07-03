"use client";

import { useState } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { UploadCsvDialog } from "@/components/shared/upload-csv-dialog";
import { DataGrid, CsvData } from "@/components/shared/data-grid";

export type { CsvData };

export function HomeClient() {
  const [csvData, setCsvData] = useState<CsvData | null>(null);

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2">
        <div className="flex items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-2 h-4 shrink-0 mt-1.5"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbPage>Home</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
        <div className="ml-auto px-4">
          <UploadCsvDialog onData={setCsvData} />
        </div>
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-4 p-6 pt-2">
        <DataGrid csvData={csvData} />
      </div>
    </>
  );
}
