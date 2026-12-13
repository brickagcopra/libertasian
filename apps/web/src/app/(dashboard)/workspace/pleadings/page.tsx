'use client';

import Link from 'next/link';
import { useState } from 'react';

import {
  usePleadings,
  usePracticeAreas,
} from '@/features/pleadings/hooks/use-pleadings';
import { useMatters } from '@/features/workspace/hooks/use-matters';
import { GeneratePleadingDialog } from '@/features/pleadings/components/generate-pleading-dialog';
import {
  PLEADING_CATEGORY_LABELS,
  PLEADING_STATUS_COLORS,
} from '@/features/pleadings/types';
import type {
  PleadingListItem,
  PracticeAreaCatalog,
} from '@/features/pleadings/types';
import { UpgradeBanner } from '@/components/paywall/upgrade-banner';
import { useCanAccessPaidFeature } from '@/hooks/useCanAccessPaidFeature';

export default function PleadingsPage() {
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [practiceArea, setPracticeArea] = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const [dialogArea, setDialogArea] = useState<string | undefined>();

  const { canAccess } = useCanAccessPaidFeature();

  const { data, isLoading, error } = usePleadings(
    {
      category: category || undefined,
      practiceArea: practiceArea || undefined,
      status: status || undefined,
    },
    { enabled: canAccess },
  );

  const { data: mattersData } = useMatters({ limit: 100 }, { enabled: canAccess });
  const matters = (mattersData?.data ?? []).map((m) => ({
    id: m.id,
    title: m.title,
  }));

  const pleadings = data?.data ?? [];
  const { data: practiceAreas } = usePracticeAreas({ enabled: canAccess });

  const openGenerate = (area?: string) => {
    setDialogArea(area);
    setShowGenerate(true);
  };

  if (!canAccess) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Drafting Skills</h1>
          <p className="mt-1 text-sm text-gray-500">
            AI-assisted Philippine pleadings, contracts and filings across 15
            practice areas, with citations
          </p>
        </div>
        <UpgradeBanner
          variant="modal"
          corpus="derivatives"
          surface="workspace/pleadings"
          message="Drafting skills are included on paid plans. Upgrade to draft pleadings, contracts and filings from templates."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Drafting Skills</h1>
          <p className="mt-1 text-sm text-gray-500">
            AI-assisted Philippine pleadings, contracts and filings across 15
            practice areas, with citations
          </p>
        </div>
        <button
          onClick={() => openGenerate()}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          New Draft
        </button>
      </div>

      {practiceAreas && (
        <SkillLibrary catalog={practiceAreas} onSelect={openGenerate} />
      )}

      <h2 className="text-lg font-semibold text-gray-900">My Drafts</h2>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={practiceArea}
          onChange={(e) => setPracticeArea(e.target.value)}
          aria-label="Filter drafts by practice area"
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
        >
          <option value="">All Practice Areas</option>
          {(practiceAreas?.areas ?? []).map((a) => (
            <option key={a.key} value={a.key}>
              {a.label}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {Object.entries(PLEADING_CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="generating">Generating</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-lg border bg-gray-100"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          Failed to load drafts:{' '}
          {error instanceof Error ? error.message : 'Unknown error'}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !error && pleadings.length === 0 && (
        <div className="rounded-lg border-2 border-dashed p-12 text-center">
          <p className="text-sm font-medium text-gray-900">
            No drafts yet
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Pick a practice area above, or start a new draft from any skill.
          </p>
          <button
            onClick={() => openGenerate()}
            className="mt-4 rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            New Draft
          </button>
        </div>
      )}

      {/* Pleading list */}
      {!isLoading && pleadings.length > 0 && (
        <div className="space-y-3">
          {pleadings.map((pleading) => (
            <PleadingCard key={pleading.id} pleading={pleading} />
          ))}
        </div>
      )}

      {/* Generate dialog */}
      <GeneratePleadingDialog
        open={showGenerate}
        onClose={() => setShowGenerate(false)}
        matters={matters}
        initialPracticeArea={dialogArea}
      />
    </div>
  );
}

function SkillLibrary({
  catalog,
  onSelect,
}: {
  catalog: PracticeAreaCatalog;
  onSelect: (area: string) => void;
}) {
  return (
    <section aria-labelledby="skill-library-heading" className="space-y-4">
      <h2 id="skill-library-heading" className="text-lg font-semibold text-gray-900">
        Skill Library
      </h2>
      {catalog.groups.map((group) => {
        const areas = catalog.areas.filter(
          (a) => a.group === group.key && a.templateCount > 0,
        );
        if (areas.length === 0) return null;
        return (
          <div key={group.key}>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              {group.label}
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {areas.map((area) => (
                <button
                  key={area.key}
                  type="button"
                  onClick={() => onSelect(area.key)}
                  className="rounded-md border border-gray-200 bg-white p-3 text-left hover:border-gray-400 hover:bg-gray-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-gray-900">
                      {area.label}
                    </span>
                    <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                      {area.templateCount} skills
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">{area.description}</p>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function PleadingCard({ pleading }: { pleading: PleadingListItem }) {
  const categoryLabel =
    PLEADING_CATEGORY_LABELS[pleading.template.category] ??
    pleading.template.category;
  const statusStyle =
    PLEADING_STATUS_COLORS[pleading.status] ?? 'bg-gray-100 text-gray-600';

  return (
    <div className="rounded-md border border-gray-200 bg-white p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <Link
            href={`/workspace/pleadings/${pleading.id}`}
            className="text-sm font-semibold text-gray-900 hover:text-gray-700"
          >
            {pleading.template.name}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <span className="rounded bg-gray-100 px-1.5 py-0.5">
              {categoryLabel}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 capitalize ${statusStyle}`}
            >
              {pleading.status}
            </span>
            <span>
              {new Date(pleading.createdAt).toLocaleDateString()}
            </span>
          </div>
          {pleading.matter && (
            <p className="mt-1 text-xs text-gray-500">
              Matter: {pleading.matter.title}
            </p>
          )}
        </div>
        {pleading.status === 'generating' && (
          <div className="flex items-center gap-1.5 text-xs text-blue-600">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-blue-500" />
            Generating...
          </div>
        )}
      </div>
    </div>
  );
}
