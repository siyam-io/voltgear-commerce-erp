import React from "react";
import { Breadcrumb, BreadcrumbItem } from "@/components/ui/Breadcrumb";

export interface CrudPageShellProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function CrudPageShell({
  title,
  description,
  breadcrumbs,
  actions,
  children,
}: CrudPageShellProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
          <h1 className="text-xl font-semibold tracking-tight text-primary">{title}</h1>
          {description && <p className="text-xs text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
