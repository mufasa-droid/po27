import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-blocks";

export interface ModulePlaceholderProps {
  title: string;
  description: string;
  phaseLabel: string;
  plannedCapabilities: readonly string[];
  emptyTitle: string;
  emptyDescription: string;
}

/**
 * Clean Phase 1 placeholder for routes whose domain persistence arrives in later phases.
 */
export function ModulePlaceholder({
  title,
  description,
  phaseLabel,
  plannedCapabilities,
  emptyTitle,
  emptyDescription,
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={phaseLabel}
        title={title}
        description={description}
        actions={<Badge tone="neutral">Route Placeholder</Badge>}
      />

      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Overview
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Planned Scope</CardTitle>
          <CardDescription>
            Scheduled for {phaseLabel} in the development roadmap.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
            {plannedCapabilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
