import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@opensearch-project/opensearch';

import { normalizeCourtKey } from '@libertasian/types';

import { deriveGrNoDigits, normalizeCitationKey } from './citation-utils';
import { MCQ_FORBIDDEN_KEYS } from './derivative-extract';
import {
  buildCaseDigestQueryBody,
  buildCitationQueryBody,
  buildDerivativeQueryBody,
  buildKeywordQueryBody,
  buildSuggestionQueryBody,
  buildVectorCourtClause,
  type RankingWeights,
} from './query-builder';
import type { QueryIntent } from './query-intent';
import {
  CASE_DIGESTS_INDEX,
  CHUNK_FIELD_MAPPINGS,
  DEFAULT_EMBEDDING_DIM,
  DERIVATIVES_INDEX,
  INDEX_TOPOLOGY,
  KEYWORD_INDEX,
  USER_UPLOADS_INDEX,
  VECTOR_INDEX,
} from './index-mappings';
import { indexRowId } from './section-chunks';

/**
 * Remove the MCQ answer-key fields from a derivative `_source` before it leaves
 * the service.
 *
 * This is the third of three independent layers. The C1 extractor never emits
 * these fields, and the `dynamic: 'strict'` mapping has no home for them — so
 * for a document written by the rebuild job this function is a no-op, and a test
 * asserts it. It exists for the documents that path does not cover: a manual
 * write, a restored snapshot, or a future mapping change. The cost of the extra
 * layer is one object copy per hit; the cost of not having it is publishing an
 * answer key.
 */
export function sanitizeDerivativeSource(
  source: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = { ...source };
  for (const key of MCQ_FORBIDDEN_KEYS) {
    delete sanitized[key];
  }
  return sanitized;
}

/**
 * Index names per PDD Section 4.4. These are ALIASES — the data lives in
 * versioned physical indices (`*_v2`). See `index-mappings.ts`.
 */
export {
  INDEX_VERSION,
  KEYWORD_INDEX,
  VECTOR_INDEX,
  USER_UPLOADS_INDEX,
  DERIVATIVES_INDEX,
  CASE_DIGESTS_INDEX,
  KEYWORD_INDEX_PHYSICAL,
  VECTOR_INDEX_PHYSICAL,
  USER_UPLOADS_INDEX_PHYSICAL,
  DERIVATIVES_INDEX_PHYSICAL,
  CASE_DIGESTS_INDEX_PHYSICAL,
} from './index-mappings';

export interface UserUploadIndexPayload {
  upload_id: string;
  organization_id: string;
  user_id: string;
  ocr_text: string;
  original_filename?: string;
  classified_document_type?: string;
  upload_type: string;
  mime_type?: string;
  privacy_level: string;
  extracted_citations?: string[];
  created_at: string;
}

export interface UserUploadSearchOptions {
  query: string;
  organizationId: string;
  filters?: {
    documentType?: string;
    dateFrom?: string;
    dateTo?: string;
  };
  from?: number;
  size?: number;
}

export interface IndexDocumentPayload {
  document_id: string;
  section_id?: string;
  title: string;
  short_title?: string;
  citation_text?: string;
  plain_text?: string;
  section_text?: string;
  document_type: string;
  court?: string;
  /**
   * snake_case form of `court`. Derived automatically by `OpenSearchService` at
   * index time — callers do not need to set it.
   */
  court_key?: string;
  ponente?: string;
  jurisdiction?: string;
  language?: string;
  status: string;
  gr_no?: string;
  /**
   * Digits-and-hyphens-only form of `gr_no`. Derived automatically by
   * `OpenSearchService` at index time — callers do not need to set it.
   */
  gr_no_digits?: string;
  docket_no?: string;
  source_id?: string;
  source_trust_level?: string;
  is_official: boolean;
  is_published: boolean;
  section_type?: string;
  /**
   * Set only on a chunk row of a long section (see `section-chunks.ts`):
   * its position, and the offsets of `section_text` within the section's
   * `plainText`. Absent on whole-section and document rows.
   */
  chunk_index?: number;
  char_start?: number;
  char_end?: number;
  decision_date?: string;
  promulgation_date?: string;
  publication_date?: string;
  created_at: string;
  bar_subjects?: string[];
  topics?: string[];
}

/**
 * One derivative artifact as it is written to the derivatives index.
 *
 * `organization_id` is OPTIONAL and must be left undefined for a row whose
 * PostgreSQL `organization_id` is NULL — never `''`, never a sentinel like
 * `'public'`. The authorization filter's public branch is
 * `must_not: { exists: { field: 'organization_id' } }`, and a keyword field
 * that is absent is the only thing `exists` reports false for. An empty string
 * is a present value: it would make every null-org row invisible to the public
 * branch and, worse, match a `term` query for `''`.
 */
export interface DerivativeDocumentPayload {
  derivative_id: string;
  derivative_type: string;
  title: string;
  body_text?: string;
  source_document_id?: string;
  /** Omit entirely when the row has no owning organization. See above. */
  organization_id?: string;
  visibility: string;
  audience?: string;
  language?: string;
  subject_codes?: string[];
  taxonomy_version?: string;
  confidence_score?: number;
  is_published: boolean;
  created_at: string;
  published_at?: string;
}

/**
 * One case digest as it is written to the case-digests index.
 *
 * **There is deliberately no `organization_id` and no `user_id` field.** The
 * mapping has no home for either (it is `dynamic: 'strict'`), and only
 * `visibility = 'public_editorial'` rows are ever written, so this index holds
 * no tenant-scoped data to leak. A payload type that cannot express a tenant
 * identifier is what makes that a compile-time property rather than a review
 * checklist item.
 *
 * `visibility` is present and is always `'public_editorial'`. It is written so
 * the invariant is inspectable in the index itself rather than only in the code
 * that filled it.
 */
export interface CaseDigestDocumentPayload {
  digest_id: string;
  title: string;
  legal_document_id?: string;
  digest_type: string;
  summary?: string;
  facts?: string;
  issues?: string;
  ruling?: string;
  doctrine?: string;
  dispositive?: string;
  petitioner_arguments?: string;
  respondent_arguments?: string;
  visibility: string;
  review_status: string;
  source_origin: string;
  confidence_score?: number;
  created_at: string;
  updated_at: string;
}

export interface VectorDocumentPayload {
  document_id: string;
  section_id?: string;
  document_type: string;
  court?: string;
  /** Derived automatically at index time, like its keyword-index counterpart. */
  court_key?: string;
  source_trust_level?: string;
  is_official: boolean;
  is_published: boolean;
  decision_date?: string;
  /** Chunk rows only; same meaning as on `IndexDocumentPayload`. */
  chunk_index?: number;
  char_start?: number;
  char_end?: number;
  embedding_vector: number[];
  text_snippet: string;
  title: string;
  citation_text?: string;
}

export interface SearchOptions {
  query: string;
  /**
   * Classified query intent. When present (SEARCH_RANKER_V2), the tiered
   * ranking builder is used; when absent the legacy single-fuzzy-multi_match
   * builder runs unchanged.
   */
  intent?: QueryIntent;
  filters?: {
    documentType?: string | string[];
    court?: string;
    barSubject?: string;
    ponente?: string;
    sourceId?: string;
    grNo?: string;
    dateFrom?: string;
    dateTo?: string;
    publishedOnly?: boolean;
  };
  /**
   * Document IDs to exclude from results (dedup suppression — non-canonical
   * duplicates and stale versions identified by the dedup engine).
   * Injected as a `must_not.terms` clause on `document_id`.
   */
  excludeDocumentIds?: string[];
  from?: number;
  size?: number;
  weights?: RankingWeights;
}

export interface VectorSearchOptions {
  vector: number[];
  filters?: {
    documentType?: string | string[];
    court?: string;
    publishedOnly?: boolean;
  };
  /**
   * Document IDs to exclude from results (dedup suppression). Injected as
   * a `must_not.terms` clause inside the kNN query's filter.
   */
  excludeDocumentIds?: string[];
  k?: number;
}

export interface SearchResultItem {
  id: string;
  score: number;
  source: Record<string, unknown>;
  highlights?: Record<string, string[]>;
}

interface SearchHit {
  _id: string;
  _score: number;
  _source: Record<string, unknown>;
  highlight?: Record<string, string[]>;
  inner_hits?: Record<string, { hits: { hits: SearchHit[] } }>;
}

/** Shape of the subset of the OpenSearch response body this service reads. */
interface OpenSearchResponseBody {
  hits: {
    total: { value: number } | number;
    max_score: number | null;
    hits: SearchHit[];
  };
  aggregations?: { total_docs?: { value: number } };
  suggest?: Record<string, { options: { text?: string }[] }[]>;
  timed_out?: boolean;
}

export interface KeywordSearchResult {
  total: number;
  /** True when `total` came from the cardinality agg (approximate by design). */
  approximateTotal: boolean;
  maxScore: number | null;
  items: SearchResultItem[];
  timedOut: boolean;
  didYouMean?: string;
}

/**
 * What a server-side index copy actually moved, measured rather than reported.
 * `reportedCreated` is the `_reindex` response's own claim, kept only so the
 * discrepancy is visible in the job log.
 */
export interface IndexCopyCounts {
  reportedCreated: number | null;
  sourceCount: number;
  destCount: number;
}

/** Poll cadence for a server-side `_reindex` task. */
const REINDEX_TASK_POLL_INTERVAL_MS = 5_000;
/** Overall copy deadline when `SEARCH_INDEX_COPY_TIMEOUT_MIN` is unset. */
export const REINDEX_TASK_DEFAULT_TIMEOUT_MIN = 60;
/** Consecutive failed `_tasks` reads before the copy is given up on. */
const REINDEX_TASK_MAX_POLL_ERRORS = 3;

/** The subset of a `_reindex` response the copy verification reads. */
interface ReindexTaskResponse {
  created?: number;
  failures?: unknown[];
}

/** The subset of `GET _tasks/<id>` the poll loop reads. */
interface ReindexTaskStatus {
  completed?: boolean;
  response?: ReindexTaskResponse;
  error?: unknown;
}

/** A task that finished in error — terminal, never retried by the poll loop. */
class ReindexTaskFailedError extends Error {}

/**
 * One line for a `_reindex` failure entry or task error. OpenSearch nests the
 * human-readable reason at `cause.reason` for per-document failures and at
 * `reason` for task-level errors; fall back to the raw JSON for anything else.
 */
function describeReindexFailure(failure: unknown): string {
  if (failure && typeof failure === 'object') {
    const record = failure as { reason?: unknown; cause?: { reason?: unknown } };
    if (typeof record.cause?.reason === 'string') return record.cause.reason;
    if (typeof record.reason === 'string') return record.reason;
  }
  return JSON.stringify(failure);
}

export interface SuggestionItem {
  id: string;
  documentId: string;
  title: string;
  citation?: string;
  grNo?: string;
  documentType?: string;
  court?: string;
  decisionDate?: string;
}

@Injectable()
export class OpenSearchService implements OnModuleInit {
  private readonly logger = new Logger(OpenSearchService.name);
  private client: Client;

  constructor(private readonly config: ConfigService) {
    const url = this.config.get<string>('OPENSEARCH_URL', 'http://localhost:9200');
    const username = this.config.get<string>('OPENSEARCH_USERNAME');
    const password = this.config.get<string>('OPENSEARCH_PASSWORD');

    this.client = new Client({
      node: url,
      ssl: { rejectUnauthorized: false },
      ...(username && password && { auth: { username, password } }),
    });
  }

  /**
   * The embedding dimension the vector index is built with. Read from config so
   * it always tracks what the embedding service actually emits — hardcoding it
   * is what left the prod vector index unusable.
   */
  get embeddingDimension(): number {
    return this.config.get<number>('EMBEDDING_DIM', DEFAULT_EMBEDDING_DIM);
  }

  async onModuleInit() {
    try {
      const info = await this.client.info();
      this.logger.log(
        `OpenSearch connected: ${info.body.version.distribution} ${info.body.version.number}`,
      );
    } catch {
      this.logger.warn('OpenSearch not available — search features will be degraded');
      return;
    }

    if (this.config.get<string>('SEARCH_AUTO_ENSURE_INDEXES', 'true') === 'false') {
      this.logger.log('SEARCH_AUTO_ENSURE_INDEXES=false — skipping index bootstrap');
      return;
    }

    // Never crash boot on an index problem: OpenSearch is a projection, not
    // the system of record (CLAUDE.md rule 4). Log and continue.
    try {
      await this.ensureIndexes();
    } catch (error) {
      this.logger.error(
        `ensureIndexes() failed during boot — continuing with degraded search: ${
          (error as Error).message
        }`,
      );
    }
  }

  /**
   * Idempotently bring the alias → physical index topology into existence.
   *
   * Three states per logical index:
   *  - alias already exists → nothing to do (NEVER repoint an existing alias
   *    here; that is the rebuild job's decision alone).
   *  - a *concrete* index occupies the alias name (this is production today,
   *    auto-created with dynamic mappings) → leave it strictly alone and warn.
   *    Only `POST /search/index/rebuild` may replace it, because that path
   *    reindexes and verifies before deleting anything.
   *  - neither exists (fresh install / CI) → create the `_v2` physical index
   *    with the explicit mapping and point the alias at it.
   */
  async ensureIndexes(): Promise<{
    created: string[];
    existing: string[];
    needsRebuild: string[];
  }> {
    const created: string[] = [];
    const existing: string[] = [];
    const needsRebuild: string[] = [];

    for (const entry of INDEX_TOPOLOGY) {
      const aliasExists = await this.aliasExists(entry.alias);
      if (aliasExists) {
        existing.push(entry.alias);
        if (entry.alias === KEYWORD_INDEX || entry.alias === VECTOR_INDEX) {
          await this.ensureChunkFields(entry.alias);
        }
        continue;
      }

      if (await this.indexExists(entry.alias)) {
        this.logger.warn(
          `"${entry.alias}" is a concrete index, not an alias — it predates the ` +
            `explicit mappings and its filters will not match. Run ` +
            `POST /search/index/rebuild to migrate it to ${entry.physical}.`,
        );
        needsRebuild.push(entry.alias);
        continue;
      }

      await this.createPhysicalIndex(
        entry.physical,
        entry.buildMapping(this.embeddingDimension),
      );
      await this.client.indices.putAlias({
        index: entry.physical,
        name: entry.alias,
        body: { is_write_index: true },
      });
      this.logger.log(`Created ${entry.physical} and aliased it as ${entry.alias}`);
      created.push(entry.alias);
    }

    return { created, existing, needsRebuild };
  }

  /**
   * Add the chunk-row fields to the physical index behind `alias`.
   *
   * Both document mappings are `dynamic: 'strict'`: a physical index created
   * before `CHUNK_FIELD_MAPPINGS` existed rejects every chunk-row write until
   * it has them. Adding fields is the one mapping change OpenSearch allows in
   * place, it is idempotent, and it never repoints the alias — the rebuild
   * stays the only path that does. Logged, never thrown: a failure here must
   * not stop the other aliases being ensured.
   */
  private async ensureChunkFields(alias: string): Promise<void> {
    try {
      await this.client.indices.putMapping({
        index: alias,
        body: { properties: CHUNK_FIELD_MAPPINGS },
      });
    } catch (error) {
      this.logger.error(
        `Could not add chunk fields to ${alias} — chunk-row writes will be ` +
          `rejected until it is rebuilt: ${(error as Error).message}`,
      );
    }
  }

  /** True when `name` resolves to an alias (as opposed to a concrete index). */
  async aliasExists(name: string): Promise<boolean> {
    const response = await this.client.indices.existsAlias({ name });
    return response.body === true;
  }

  /** True when `name` exists as an index or alias. */
  async indexExists(name: string): Promise<boolean> {
    const response = await this.client.indices.exists({ index: name });
    return response.body === true;
  }

  /**
   * Resolve the physical index (or indices) an alias currently points at.
   * Returns an empty array when the alias does not exist.
   */
  async resolveAliasTargets(alias: string): Promise<string[]> {
    try {
      const response = await this.client.indices.getAlias({ name: alias });
      return Object.keys(response.body as Record<string, unknown>);
    } catch {
      return [];
    }
  }

  /**
   * Create a physical index, failing loudly if it already exists. Callers that
   * want idempotency check `indexExists()` first.
   */
  async createPhysicalIndex(
    indexName: string,
    mapping: Record<string, unknown>,
  ): Promise<void> {
    await this.client.indices.create({ index: indexName, body: mapping });
  }

  async deleteIndex(indexName: string): Promise<void> {
    await this.client.indices.delete({ index: indexName });
  }

  async refreshIndex(indexName: string): Promise<void> {
    await this.client.indices.refresh({ index: indexName });
  }

  async countIndex(indexName: string): Promise<number> {
    const response = await this.client.count({ index: indexName });
    return (response.body as { count: number }).count;
  }

  /**
   * Atomically swap an alias onto `target`, optionally deleting the concrete
   * index that currently squats on the alias name in the SAME request.
   *
   * `remove_index` is the only way to go from "concrete index named X" to
   * "alias X → X_v2" without a window in which X does not resolve at all.
   * Callers MUST have verified the target's doc count first — this method is
   * deliberately dumb about safety so the ordering is testable in one place.
   */
  async swapAlias(options: {
    alias: string;
    target: string;
    removeConcreteIndex?: boolean;
    detachFrom?: string[];
  }): Promise<void> {
    const actions: Record<string, unknown>[] = [];
    if (options.removeConcreteIndex) {
      actions.push({ remove_index: { index: options.alias } });
    }
    for (const previous of options.detachFrom ?? []) {
      actions.push({ remove: { index: previous, alias: options.alias } });
    }
    actions.push({
      add: { index: options.target, alias: options.alias, is_write_index: true },
    });
    await this.client.indices.updateAliases({ body: { actions } });
  }

  /**
   * Server-side copy of one index into another. Used for the vector and
   * user-upload indices, whose payloads (embeddings, OCR text) are expensive or
   * impossible to regenerate — a `_reindex` preserves them for free.
   *
   * Returns the counts BOTH sides actually hold, read back with `_count` after
   * a refresh, plus whatever the `_reindex` response claimed. The claim is
   * logged, never trusted: on the production Phase A run it reported
   * `created: 0` for copies that landed 12,196 and 2 documents correctly, and a
   * copy result of 0 that cannot be distinguished from a swallowed error is the
   * dangerous half of that bug.
   */
  async reindexInto(source: string, dest: string): Promise<IndexCopyCounts> {
    // Start the copy as a server-side task and poll it, rather than holding one
    // HTTP request open for the whole copy. On prod the 1.6 GB vector index
    // outlived the client's request timeout; the client then RETRIED the
    // request, and four duplicate `_reindex` tasks wrote into one target.
    // `maxRetries: 0` scopes the no-retry rule to this call alone — a retried
    // start is a second copy, not a second attempt at the same one.
    const started = await this.client.reindex(
      {
        wait_for_completion: false,
        refresh: true,
        body: { source: { index: source }, dest: { index: dest } },
      },
      { maxRetries: 0 },
    );
    const taskId = (started.body as { task?: unknown }).task;
    if (typeof taskId !== 'string' || taskId.length === 0) {
      throw new Error(`_reindex ${source} → ${dest} did not return a task id`);
    }

    const body = await this.awaitReindexTask(taskId, source, dest);
    const failures = body.failures ?? [];
    if (failures.length > 0) {
      throw new Error(
        `_reindex ${source} → ${dest} reported ${failures.length} document ` +
          `failure(s); first: ${describeReindexFailure(failures[0])}`,
      );
    }

    // Refresh the destination explicitly: `refresh: true` on the reindex covers
    // it, but the count below is the verification, so it does not get to depend
    // on a flag whose semantics we are already not trusting.
    await this.refreshIndex(dest);

    return {
      reportedCreated: typeof body.created === 'number' ? body.created : null,
      sourceCount: await this.countIndex(source),
      destCount: await this.countIndex(dest),
    };
  }

  /**
   * Poll `_tasks/<id>` until the reindex task completes, and return its final
   * response. Past the deadline (`SEARCH_INDEX_COPY_TIMEOUT_MIN`) the task is
   * CANCELLED before throwing: a copy that keeps running after the rebuild has
   * given up on it would keep writing into an index nobody is verifying.
   */
  private async awaitReindexTask(
    taskId: string,
    source: string,
    dest: string,
  ): Promise<ReindexTaskResponse> {
    const timeoutMin = this.config.get<number>(
      'SEARCH_INDEX_COPY_TIMEOUT_MIN',
      REINDEX_TASK_DEFAULT_TIMEOUT_MIN,
    );
    const deadline = Date.now() + timeoutMin * 60_000;
    let consecutivePollErrors = 0;

    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, REINDEX_TASK_POLL_INTERVAL_MS));

      try {
        const { body } = await this.client.tasks.get({ task_id: taskId });
        consecutivePollErrors = 0;
        const status = body as ReindexTaskStatus;
        if (status.completed) {
          if (status.error) {
            throw new ReindexTaskFailedError(
              `_reindex ${source} → ${dest} task ${taskId} failed: ` +
                describeReindexFailure(status.error),
            );
          }
          return status.response ?? {};
        }
      } catch (error) {
        if (error instanceof ReindexTaskFailedError) throw error;
        // One slow `_tasks` read is not a failed copy; a run of them is.
        consecutivePollErrors += 1;
        if (consecutivePollErrors >= REINDEX_TASK_MAX_POLL_ERRORS) {
          await this.cancelReindexTask(taskId);
          throw new Error(
            `_reindex ${source} → ${dest} task ${taskId} could not be polled ` +
              `${consecutivePollErrors} times in a row (cancelled): ` +
              `${(error as Error).message}`,
          );
        }
      }

      if (Date.now() >= deadline) {
        await this.cancelReindexTask(taskId);
        throw new Error(
          `_reindex ${source} → ${dest} task ${taskId} did not finish within ` +
            `${timeoutMin} min (cancelled)`,
        );
      }
    }
  }

  /** Best-effort: a failed cancel is logged, never allowed to mask the cause. */
  private async cancelReindexTask(taskId: string): Promise<void> {
    try {
      await this.client.tasks.cancel({ task_id: taskId });
    } catch (error) {
      this.logger.error(
        `Failed to cancel _reindex task ${taskId}: ${(error as Error).message}`,
      );
    }
  }

  async indexDocument(doc: IndexDocumentPayload) {
    const id = indexRowId(doc);
    try {
      await this.client.index({
        index: KEYWORD_INDEX,
        id,
        body: this.withDerivedFields(doc),
        refresh: 'false',
      });
    } catch (error) {
      this.logger.error(`Failed to index document ${id}`, error);
      throw error;
    }
  }

  /**
   * Populate index-time computed fields. Centralised here so every write path
   * (single, bulk, rebuild job) produces identical documents.
   */
  private withDerivedFields(doc: IndexDocumentPayload): Record<string, unknown> {
    const grNoDigits = deriveGrNoDigits(doc.gr_no ?? doc.docket_no);
    const payload: Record<string, unknown> = { ...doc };
    if (grNoDigits) {
      payload['gr_no_digits'] = grNoDigits;
    } else {
      delete payload['gr_no_digits'];
    }

    const courtKey = normalizeCourtKey(doc.court);
    if (courtKey) {
      payload['court_key'] = courtKey;
    } else {
      delete payload['court_key'];
    }
    return payload;
  }

  /**
   * Vector-index counterpart of `withDerivedFields`. Separate because the two
   * indices carry different field sets, but the `court_key` derivation must be
   * identical — a filter that matched one index and not the other is exactly
   * the class of bug this field exists to close.
   */
  private withVectorDerivedFields(
    doc: VectorDocumentPayload,
  ): Record<string, unknown> {
    const payload: Record<string, unknown> = { ...doc };
    const courtKey = normalizeCourtKey(doc.court);
    if (courtKey) {
      payload['court_key'] = courtKey;
    } else {
      delete payload['court_key'];
    }
    return payload;
  }

  async bulkIndexDocuments(docs: IndexDocumentPayload[], targetIndex = KEYWORD_INDEX) {
    if (docs.length === 0) return { indexed: 0, errors: 0 };

    const body: Record<string, unknown>[] = [];
    for (const doc of docs) {
      const id = indexRowId(doc);
      body.push({ index: { _index: targetIndex, _id: id } });
      body.push(this.withDerivedFields(doc));
    }

    try {
      const response = await this.client.bulk({ body, refresh: 'false' });
      let errorCount = 0;
      if (response.body.errors) {
        const items = response.body.items as Record<string, Record<string, unknown>>[];
        errorCount = items.filter((item) => item['index']?.['error']).length;
      }

      if (errorCount > 0) {
        this.logger.warn(
          `Bulk index: ${docs.length - errorCount}/${docs.length} succeeded, ${errorCount} errors`,
        );
      }

      return { indexed: docs.length - errorCount, errors: errorCount };
    } catch (error) {
      this.logger.error('Bulk index failed', error);
      throw error;
    }
  }

  /**
   * Temporarily relax an index's refresh interval.
   *
   * Per CLAUDE.md the bulk ingestion path runs the destination at `30s` and
   * restores it afterwards: refreshing every 5s while pushing ~100k documents
   * builds and discards segments for readers nobody has yet, since the index is
   * unaliased until it verifies.
   *
   * The caller MUST restore the original value in a `finally`, otherwise a
   * failed rebuild leaves a 30s-stale index behind the alias.
   */
  async setRefreshInterval(indexName: string, interval: string): Promise<void> {
    await this.client.indices.putSettings({
      index: indexName,
      body: { index: { refresh_interval: interval } },
    });
  }

  /**
   * Bulk-write derivative artifacts.
   *
   * Deliberately NOT a variant of `bulkIndexDocuments`: that method counts
   * per-item failures and returns them as `{ indexed, errors }`, which is right
   * for the keyword path where the caller reconciles against a source-derived
   * floor. Here a per-item failure THROWS.
   *
   * The reason is the mapping. The derivatives index is `dynamic: 'strict'`
   * with no field for an MCQ answer key, so the way a regressed extractor
   * surfaces is precisely a per-item `strict_dynamic_mapping_exception`.
   * Counting that as "1 error out of 500" and continuing would turn the
   * security control into a log line and let the rest of the batch — with the
   * alias swap behind it — proceed as if healthy. A rejected item means the
   * documents being written no longer match the contract, so the whole rebuild
   * stops before anything is aliased.
   *
   * `organization_id` is stripped when null/undefined/empty as a second line of
   * defence behind `toDerivativePayload`; see DerivativeDocumentPayload.
   */
  async bulkIndexDerivatives(
    docs: DerivativeDocumentPayload[],
    targetIndex: string,
  ): Promise<{ indexed: number }> {
    if (docs.length === 0) return { indexed: 0 };

    const body: Record<string, unknown>[] = [];
    for (const doc of docs) {
      body.push({ index: { _index: targetIndex, _id: doc.derivative_id } });
      body.push(this.withDerivativeDerivedFields(doc));
    }

    const response = await this.client.bulk({ body, refresh: 'false' });
    if (response.body.errors) {
      const items = response.body.items as Record<string, Record<string, unknown>>[];
      const failures = items
        .filter((item) => item['index']?.['error'])
        .map((item) => item['index']?.['error']);
      throw new Error(
        `Bulk index into ${targetIndex} rejected ${failures.length} of ${docs.length} ` +
          `derivative(s): ${JSON.stringify(failures.slice(0, 3))}`,
      );
    }

    return { indexed: docs.length };
  }

  /**
   * Drop `organization_id` unless it is a non-empty string. Centralised for the
   * same reason `withDerivedFields` is: every write path must produce identical
   * documents, and this particular omission is load-bearing for authorization.
   */
  private withDerivativeDerivedFields(
    doc: DerivativeDocumentPayload,
  ): Record<string, unknown> {
    const payload: Record<string, unknown> = { ...doc };
    const organizationId = doc.organization_id;
    if (typeof organizationId !== 'string' || organizationId.length === 0) {
      delete payload['organization_id'];
    }
    return payload;
  }

  /**
   * Bulk-write case digests.
   *
   * Modelled on `bulkIndexDerivatives`, including the decision that a per-item
   * failure THROWS rather than being counted. The reason is the same: the
   * mapping is `dynamic: 'strict'` and has no field for a tenant identifier, so
   * the way an indexer regression surfaces is precisely a per-item
   * `strict_dynamic_mapping_exception`. Counting that as "1 error out of 500"
   * and continuing would turn the control into a log line and let the rest of
   * the batch — with the alias swap behind it — proceed as if healthy.
   */
  async bulkIndexCaseDigests(
    docs: CaseDigestDocumentPayload[],
    targetIndex: string,
  ): Promise<{ indexed: number }> {
    if (docs.length === 0) return { indexed: 0 };

    const body: Record<string, unknown>[] = [];
    for (const doc of docs) {
      body.push({ index: { _index: targetIndex, _id: doc.digest_id } });
      body.push({ ...doc });
    }

    const response = await this.client.bulk({ body, refresh: 'false' });
    if (response.body.errors) {
      const items = response.body.items as Record<string, Record<string, unknown>>[];
      const failures = items
        .filter((item) => item['index']?.['error'])
        .map((item) => item['index']?.['error']);
      throw new Error(
        `Bulk index into ${targetIndex} rejected ${failures.length} of ${docs.length} ` +
          `case digest(s): ${JSON.stringify(failures.slice(0, 3))}`,
      );
    }

    return { indexed: docs.length };
  }

  async removeDocument(documentId: string) {
    try {
      await this.client.deleteByQuery({
        index: KEYWORD_INDEX,
        body: {
          query: { term: { document_id: documentId } },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to remove document ${documentId}`, error);
    }
  }

  /**
   * BM25 keyword search.
   *
   * Two builders live here during the SEARCH_RANKER_V2 rollout: the tiered v2
   * builder (used when `options.intent` is supplied) and the original
   * single-fuzzy-multi_match v1 builder, retained unchanged for one release so
   * the flag can be flipped back without a code deploy.
   */
  async searchKeyword(options: SearchOptions): Promise<KeywordSearchResult> {
    const { intent, from = 0, size = 20 } = options;

    const body = intent
      ? buildKeywordQueryBody({
          intent,
          filters: options.filters,
          excludeDocumentIds: options.excludeDocumentIds,
          from,
          size,
          weights: options.weights,
        })
      : this.buildLegacyKeywordBody(options);

    try {
      const response = await this.client.search({ index: KEYWORD_INDEX, body });
      return this.parseKeywordResponse(response.body as OpenSearchResponseBody, Boolean(intent));
    } catch (error) {
      this.logger.error('Search failed', error);
      throw error;
    }
  }

  private parseKeywordResponse(
    responseBody: OpenSearchResponseBody,
    collapsed: boolean,
  ): KeywordSearchResult {
    const hits = responseBody.hits;
    const rawTotal = typeof hits.total === 'number' ? hits.total : hits.total.value;

    // With `collapse`, hits.total still counts raw section hits — the
    // cardinality agg over document_id is the distinct-document count and is
    // what callers must report as `total`.
    const cardinality = responseBody.aggregations?.total_docs?.value;
    const total = collapsed && typeof cardinality === 'number' ? cardinality : rawTotal;

    const didYouMean = this.extractDidYouMean(responseBody);

    return {
      total,
      approximateTotal: collapsed && typeof cardinality === 'number',
      maxScore: hits.max_score,
      items: hits.hits.map((hit) => this.toResultItem(hit)),
      timedOut: Boolean(responseBody.timed_out),
      ...(didYouMean && { didYouMean }),
    };
  }

  /**
   * Prefer the collapsed `inner_hits` highlight: the outer hit is whichever
   * section OpenSearch collapsed on, but `best_section` is the highest-scoring
   * passage for that document, which is what the user should see.
   */
  private toResultItem(hit: SearchHit): SearchResultItem {
    const innerHits = hit.inner_hits?.['best_section']?.hits?.hits ?? [];
    const best = innerHits[0];
    const highlights = best?.highlight ?? hit.highlight ?? {};

    return {
      id: hit._id,
      score: hit._score,
      source: hit._source,
      highlights,
    };
  }

  private extractDidYouMean(responseBody: OpenSearchResponseBody): string | undefined {
    const options = responseBody.suggest?.['did_you_mean']?.[0]?.options ?? [];
    const first = options[0];
    return first && typeof first.text === 'string' ? first.text : undefined;
  }

  /**
   * Legacy v1 query builder. Kept byte-for-byte so `SEARCH_RANKER_V2=false`
   * restores the exact previous behaviour. Delete one release after the v2
   * rollout is confirmed.
   */
  private buildLegacyKeywordBody(options: SearchOptions): Record<string, unknown> {
    const { query, filters, excludeDocumentIds, from = 0, size = 20 } = options;

    const must: Record<string, unknown>[] = [];
    const filter: Record<string, unknown>[] = [];
    const mustNot: Record<string, unknown>[] = [];

    must.push({
      multi_match: {
        query,
        fields: ['title^3', 'short_title^2', 'citation_text^4', 'plain_text', 'section_text', 'gr_no^5'],
        type: 'best_fields',
        fuzziness: 'AUTO',
      },
    });

    if (filters?.documentType) {
      // Single value keeps the original `term` clause byte-for-byte; only the
      // new multi-select array shape widens to `terms`.
      filter.push(
        Array.isArray(filters.documentType)
          ? { terms: { document_type: filters.documentType } }
          : { term: { document_type: filters.documentType } },
      );
    }
    if (filters?.court) {
      // court_key, not court — see the mapping comment. The v1 builder is
      // otherwise kept byte-for-byte, but a filter that silently matches
      // nothing is not behaviour worth preserving behind the rollback flag.
      filter.push({ term: { court_key: filters.court } });
    }
    if (filters?.barSubject) {
      filter.push({ term: { bar_subjects: filters.barSubject } });
    }
    if (filters?.ponente) {
      filter.push({ term: { ponente: filters.ponente } });
    }
    if (filters?.sourceId) {
      filter.push({ term: { source_id: filters.sourceId } });
    }
    if (filters?.grNo) {
      filter.push({ term: { gr_no: filters.grNo } });
    }
    if (filters?.publishedOnly) {
      filter.push({ term: { is_published: true } });
    }
    if (filters?.dateFrom || filters?.dateTo) {
      const range: Record<string, string> = {};
      if (filters.dateFrom) range['gte'] = filters.dateFrom;
      if (filters.dateTo) range['lte'] = filters.dateTo;
      filter.push({ range: { decision_date: range } });
    }

    if (!filters?.publishedOnly) {
      filter.push({ terms: { status: ['published', 'indexed'] } });
    }

    if (excludeDocumentIds && excludeDocumentIds.length > 0) {
      mustNot.push({ terms: { document_id: excludeDocumentIds } });
    }

    const boolQuery: Record<string, unknown> = { must, filter };
    if (mustNot.length > 0) {
      boolQuery['must_not'] = mustNot;
    }

    return {
      query: { bool: boolQuery },
      highlight: {
        fields: {
          plain_text: { fragment_size: 200, number_of_fragments: 3 },
          section_text: { fragment_size: 200, number_of_fragments: 3 },
          title: {},
        },
        pre_tags: ['<mark>'],
        post_tags: ['</mark>'],
      },
      from,
      size,
      timeout: '5s',
    };
  }

  /**
   * BM25 search over the derivatives index.
   *
   * `visibilityFilter` is a required argument, not an option: this index is
   * multi-tenant, so a query without the filter is a cross-tenant read. Making
   * it impossible to omit is the point — see `buildDerivativeQueryBody`.
   *
   * Every returned `_source` passes through `sanitizeDerivativeSource`, which
   * strips the MCQ answer-key fields. They cannot be in the index (the C1
   * extractor never emits them and the mapping has no field for them), so this
   * is redundant by design — a third layer that holds if the first two are ever
   * bypassed by a hand-written document or a future mapping change.
   */
  async searchDerivatives(options: {
    query: string;
    visibilityFilter: Record<string, unknown>;
    from?: number;
    size?: number;
  }): Promise<KeywordSearchResult> {
    const body = buildDerivativeQueryBody(options);
    const response = await this.client.search({ index: DERIVATIVES_INDEX, body });
    const parsed = response.body as OpenSearchResponseBody;
    const hits = parsed.hits;
    const total = typeof hits.total === 'number' ? hits.total : hits.total.value;

    return {
      total,
      approximateTotal: false,
      maxScore: hits.max_score,
      timedOut: parsed.timed_out === true,
      items: hits.hits.map((hit) => ({
        id: hit._id,
        score: hit._score,
        source: sanitizeDerivativeSource(hit._source),
        ...(hit.highlight && { highlights: hit.highlight }),
      })),
    };
  }

  /**
   * BM25 search over the case-digests index.
   *
   * There is no `visibilityFilter` argument here, and its absence is deliberate
   * rather than an omission — see `buildCaseDigestQueryBody`. This index holds
   * only `visibility = 'public_editorial'` rows and its mapping has no field for
   * a tenant identifier, so the authorization boundary is enforced at write
   * time. Contrast `searchDerivatives`, whose index IS multi-tenant and whose
   * filter is therefore a required argument.
   *
   * No `_source` sanitizer either, for the same structural reason: the MCQ
   * answer-key problem does not exist for this corpus. `digests` has no
   * answer-key column, and the mapping enumerates every field that can be
   * written.
   */
  async searchCaseDigests(options: {
    query: string;
    from?: number;
    size?: number;
  }): Promise<KeywordSearchResult> {
    const body = buildCaseDigestQueryBody(options);
    const response = await this.client.search({ index: CASE_DIGESTS_INDEX, body });
    const parsed = response.body as OpenSearchResponseBody;
    const hits = parsed.hits;
    const total = typeof hits.total === 'number' ? hits.total : hits.total.value;

    return {
      total,
      approximateTotal: false,
      maxScore: hits.max_score,
      timedOut: parsed.timed_out === true,
      items: hits.hits.map((hit) => ({
        id: hit._id,
        score: hit._score,
        source: hit._source,
        ...(hit.highlight && { highlights: hit.highlight }),
      })),
    };
  }

  /**
   * Exact citation lookup. Every clause is a `term` against a normalized
   * keyword field, so a near-miss docket (246499) can never outscore the exact
   * one (246999) — which it did under the previous fuzzy `match_phrase` model.
   */
  async searchExactCitation(citation: string, documentTypes?: readonly string[]) {
    const body = buildCitationQueryBody(
      citation,
      deriveGrNoDigits(citation),
      10,
      documentTypes,
    );

    try {
      const response = await this.client.search({ index: KEYWORD_INDEX, body });
      const hits = (response.body as OpenSearchResponseBody).hits;
      const total = typeof hits.total === 'number' ? hits.total : hits.total.value;

      return {
        total,
        items: hits.hits.map((hit) => ({
          id: hit._id,
          score: hit._score,
          source: hit._source,
        })),
      };
    } catch (error) {
      this.logger.error('Citation search failed', error);
      throw error;
    }
  }

  /**
   * Typeahead suggestions. Backed by the `title.suggest` search_as_you_type
   * field plus prefix matches on the normalized citation keys, collapsed to one
   * row per document and filtered to published content.
   *
   * Returns a flat, UI-shaped row rather than a raw hit — callers render these
   * directly in a dropdown.
   */
  async searchSuggestions(
    prefix: string,
    limit = 10,
    documentTypes?: readonly string[],
  ): Promise<SuggestionItem[]> {
    const body = buildSuggestionQueryBody(prefix, limit, documentTypes);

    try {
      const response = await this.client.search({ index: KEYWORD_INDEX, body });
      const hits = (response.body as OpenSearchResponseBody).hits;

      return hits.hits.map((hit) => {
        const source = hit._source;
        const str = (key: string): string | undefined =>
          typeof source[key] === 'string' ? (source[key] as string) : undefined;

        return {
          id: hit._id,
          documentId: str('document_id') ?? hit._id,
          title: str('title') ?? '',
          ...(str('citation_text') && { citation: str('citation_text')! }),
          ...(str('gr_no') && { grNo: str('gr_no')! }),
          ...(str('document_type') && { documentType: str('document_type')! }),
          ...(str('court') && { court: str('court')! }),
          ...(str('decision_date') && { decisionDate: str('decision_date')! }),
        };
      });
    } catch (error) {
      this.logger.error(`Suggestions search failed: ${(error as Error).message}`);
      return [];
    }
  }

  /**
   * Index a document's vector embedding into the vector index.
   */
  async indexVectorDocument(doc: VectorDocumentPayload) {
    const id = indexRowId(doc);
    try {
      await this.client.index({
        index: VECTOR_INDEX,
        id,
        body: this.withVectorDerivedFields(doc),
        refresh: 'false',
      });
    } catch (error) {
      this.logger.error(`Failed to index vector for ${id}`, error);
      throw error;
    }
  }

  /**
   * Which of these `_id`s already exist in the vector index.
   *
   * Uses `_mget` with `_source: false` so the response carries only ids and a
   * `found` flag — no embeddings come back over the wire, which matters when
   * the caller is diffing ~90k ids against the index.
   *
   * Propagates transport errors rather than reporting an empty set: "nothing
   * exists" would make a gap enumeration claim the whole corpus is missing and
   * re-embed hours of work that is already indexed.
   */
  async findExistingVectorIds(
    ids: readonly string[],
    targetIndex = VECTOR_INDEX,
  ): Promise<Set<string>> {
    const found = new Set<string>();
    if (ids.length === 0) return found;

    const chunkSize = 1000;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const chunk = ids.slice(i, i + chunkSize) as string[];
      const response = await this.client.mget({
        index: targetIndex,
        body: { ids: chunk },
        _source: false,
      });
      const docs = (response.body.docs ?? []) as { _id: string; found?: boolean }[];
      for (const doc of docs) {
        if (doc.found) found.add(doc._id);
      }
    }
    return found;
  }

  /**
   * Every vector `_id` currently held for each of these documents.
   *
   * One `terms` query per call on `document_id`, `_source` limited to that one
   * field, so no embeddings come back over the wire. A document whose hits
   * exceed what one page returned is reported in `incomplete` rather than
   * truncated: a caller deciding what to DELETE must never mistake "not
   * listed" for "does not exist".
   *
   * Propagates transport errors, for the same reason as
   * `findExistingVectorIds`.
   */
  async findVectorIdsForDocuments(
    documentIds: readonly string[],
    targetIndex = VECTOR_INDEX,
  ): Promise<{ idsByDocument: Map<string, string[]>; incomplete: Set<string> }> {
    const idsByDocument = new Map<string, string[]>();
    const incomplete = new Set<string>();
    if (documentIds.length === 0) return { idsByDocument, incomplete };

    const pageSize = 10_000;
    for (const documentId of documentIds) {
      const response = await this.client.search({
        index: targetIndex,
        body: {
          query: { term: { document_id: documentId } },
          _source: ['document_id'],
          size: pageSize,
          track_total_hits: true,
        },
      });
      const hits = (response.body.hits?.hits ?? []) as { _id: string }[];
      const totalRaw = response.body.hits?.total as
        | number
        | { value: number }
        | undefined;
      const total =
        typeof totalRaw === 'number' ? totalRaw : (totalRaw?.value ?? hits.length);
      idsByDocument.set(
        documentId,
        hits.map((hit) => hit._id),
      );
      if (total > hits.length) incomplete.add(documentId);
    }
    return { idsByDocument, incomplete };
  }

  /**
   * Delete these `_id`s from the vector index in one bulk request.
   *
   * A `not_found` result counts as deleted: the goal is that the id is absent,
   * and a re-run over the same list must converge rather than report failure.
   */
  async deleteVectorIds(
    ids: readonly string[],
    targetIndex = VECTOR_INDEX,
  ): Promise<{ deleted: number; failedIds: string[] }> {
    if (ids.length === 0) return { deleted: 0, failedIds: [] };

    const body = ids.map((id) => ({ delete: { _index: targetIndex, _id: id } }));
    const response = await this.client.bulk({ body, refresh: 'false' });
    const failedIds: string[] = [];
    if (response.body.errors) {
      const items = response.body.items as Record<string, Record<string, unknown>>[];
      for (const item of items) {
        const entry = item['delete'];
        const status = entry?.['status'];
        if (entry?.['error'] && status !== 404) {
          const id = entry['_id'];
          if (typeof id === 'string') failedIds.push(id);
        }
      }
    }
    return { deleted: ids.length - failedIds.length, failedIds };
  }

  /**
   * Every keyword-index `_id` held for one document (its document row,
   * section rows and chunk rows). Same contract as
   * `findVectorIdsForDocuments`: a truncated listing is reported, never
   * silently short.
   */
  async findKeywordIdsForDocument(
    documentId: string,
  ): Promise<{ ids: string[]; incomplete: boolean }> {
    const { idsByDocument, incomplete } = await this.findVectorIdsForDocuments(
      [documentId],
      KEYWORD_INDEX,
    );
    return {
      ids: idsByDocument.get(documentId) ?? [],
      incomplete: incomplete.has(documentId),
    };
  }

  /** Delete these `_id`s from the keyword index; see `deleteVectorIds`. */
  async deleteKeywordIds(
    ids: readonly string[],
  ): Promise<{ deleted: number; failedIds: string[] }> {
    return this.deleteVectorIds(ids, KEYWORD_INDEX);
  }

  /**
   * Bulk index vector documents into the vector index.
   *
   * Returns the failed `_id`s alongside the counts. Without them a caller can
   * only say "3 of 64 failed" and has to guess which document to mark — the
   * backfill records a per-document outcome, so an aggregate count is not
   * enough to be honest about what actually landed.
   */
  async bulkIndexVectorDocuments(
    docs: VectorDocumentPayload[],
    targetIndex = VECTOR_INDEX,
  ): Promise<{
    indexed: number;
    errors: number;
    failedIds: string[];
    /** First error reason seen, for the log line and the persisted status row. */
    firstErrorReason?: string;
  }> {
    if (docs.length === 0) return { indexed: 0, errors: 0, failedIds: [] };

    const body: Record<string, unknown>[] = [];
    for (const doc of docs) {
      const id = indexRowId(doc);
      body.push({ index: { _index: targetIndex, _id: id } });
      body.push(this.withVectorDerivedFields(doc));
    }

    try {
      const response = await this.client.bulk({ body, refresh: 'false' });
      const failedIds: string[] = [];
      let firstErrorReason: string | undefined;
      if (response.body.errors) {
        const items = response.body.items as Record<string, Record<string, unknown>>[];
        for (const item of items) {
          const entry = item['index'];
          const error = entry?.['error'] as Record<string, unknown> | undefined;
          if (!error) continue;
          const id = entry?.['_id'];
          if (typeof id === 'string') failedIds.push(id);
          firstErrorReason ??=
            (typeof error['reason'] === 'string' ? error['reason'] : undefined) ??
            (typeof error['type'] === 'string' ? error['type'] : undefined) ??
            'unknown bulk error';
        }
      }
      if (failedIds.length > 0) {
        this.logger.warn(
          `Bulk vector index: ${docs.length - failedIds.length}/${docs.length} succeeded, ` +
            `${failedIds.length} errors (first: ${firstErrorReason})`,
        );
      }
      return {
        indexed: docs.length - failedIds.length,
        errors: failedIds.length,
        failedIds,
        ...(firstErrorReason ? { firstErrorReason } : {}),
      };
    } catch (error) {
      this.logger.error('Bulk vector index failed', error);
      throw error;
    }
  }

  /**
   * kNN vector search on the vector index.
   * Uses OpenSearch kNN query with optional metadata filters.
   */
  async searchVector(options: VectorSearchOptions): Promise<{
    items: SearchResultItem[];
    timedOut: boolean;
  }> {
    const { vector, filters, excludeDocumentIds, k = 20 } = options;

    const filterClauses: Record<string, unknown>[] = [];
    const mustNotClauses: Record<string, unknown>[] = [];
    if (filters?.documentType) {
      // `terms` for a list, `term` for a scalar — VectorSearchOptions has always
      // typed this as `string | string[]`, and the free-tier document-type
      // allowlist is the first caller to pass the array form.
      filterClauses.push(
        Array.isArray(filters.documentType)
          ? { terms: { document_type: filters.documentType } }
          : { term: { document_type: filters.documentType } },
      );
    }
    if (filters?.court) {
      filterClauses.push(buildVectorCourtClause(filters.court));
    }
    if (filters?.publishedOnly) {
      filterClauses.push({ term: { is_published: true } });
    }
    if (excludeDocumentIds && excludeDocumentIds.length > 0) {
      mustNotClauses.push({ terms: { document_id: excludeDocumentIds } });
    }

    const knnQuery: Record<string, unknown> = {
      embedding_vector: {
        vector,
        k,
      },
    };

    // Apply pre-filters if any
    if (filterClauses.length > 0 || mustNotClauses.length > 0) {
      const knnBool: Record<string, unknown> = {};
      if (filterClauses.length > 0) knnBool['must'] = filterClauses;
      if (mustNotClauses.length > 0) knnBool['must_not'] = mustNotClauses;
      knnQuery['filter'] = { bool: knnBool };
    }

    const body: Record<string, unknown> = {
      size: k,
      query: { knn: knnQuery },
      timeout: '5s',
    };

    try {
      const response = await this.client.search({ index: VECTOR_INDEX, body });
      const hits = response.body.hits as {
        hits: SearchHit[];
      };

      return {
        items: hits.hits.map((hit: SearchHit) => ({
          id: hit._id,
          score: hit._score,
          source: hit._source,
        })),
        timedOut: response.body.timed_out as boolean,
      };
    } catch (error) {
      this.logger.error('Vector search failed', error);
      throw error;
    }
  }

  /**
   * Remove a document from both keyword and vector indexes.
   */
  async removeDocumentFromAllIndexes(documentId: string) {
    await this.removeDocument(documentId);
    try {
      await this.client.deleteByQuery({
        index: VECTOR_INDEX,
        body: {
          query: { term: { document_id: documentId } },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to remove vector for document ${documentId}`, error);
    }
  }

  // ---- User Uploads Index ----

  async indexUserUpload(doc: UserUploadIndexPayload) {
    try {
      await this.client.index({
        index: USER_UPLOADS_INDEX,
        id: doc.upload_id,
        body: doc as unknown as Record<string, unknown>,
        refresh: 'false',
      });
    } catch (error) {
      this.logger.error(`Failed to index user upload ${doc.upload_id}`, error);
      throw error;
    }
  }

  async removeUserUpload(uploadId: string) {
    try {
      await this.client.delete({
        index: USER_UPLOADS_INDEX,
        id: uploadId,
      });
    } catch (error) {
      this.logger.warn(`Failed to remove user upload ${uploadId} from index`, error);
    }
  }

  async searchUserUploads(options: UserUploadSearchOptions) {
    const { query, organizationId, filters, from = 0, size = 20 } = options;

    // Tenant isolation: organization_id is ALWAYS required (per CLAUDE.md)
    const filter: Record<string, unknown>[] = [
      { term: { organization_id: organizationId } },
    ];

    if (filters?.documentType) {
      filter.push({ term: { classified_document_type: filters.documentType } });
    }
    if (filters?.dateFrom || filters?.dateTo) {
      const range: Record<string, string> = {};
      if (filters.dateFrom) range['gte'] = filters.dateFrom;
      if (filters.dateTo) range['lte'] = filters.dateTo;
      filter.push({ range: { created_at: range } });
    }

    const body: Record<string, unknown> = {
      query: {
        bool: {
          must: [
            {
              multi_match: {
                query,
                fields: ['ocr_text', 'original_filename^2'],
                type: 'best_fields',
                fuzziness: 'AUTO',
              },
            },
          ],
          filter,
        },
      },
      highlight: {
        fields: {
          ocr_text: { fragment_size: 200, number_of_fragments: 3 },
          original_filename: {},
        },
        pre_tags: ['<mark>'],
        post_tags: ['</mark>'],
      },
      from,
      size,
      timeout: '5s',
    };

    try {
      const response = await this.client.search({ index: USER_UPLOADS_INDEX, body });
      const hits = response.body.hits as {
        total: { value: number } | number;
        max_score: number | null;
        hits: SearchHit[];
      };

      const total = typeof hits.total === 'number' ? hits.total : hits.total.value;

      return {
        total,
        maxScore: hits.max_score,
        items: hits.hits.map((hit: SearchHit) => ({
          id: hit._id,
          score: hit._score,
          source: hit._source,
          highlights: hit.highlight ?? {},
        })),
        timedOut: response.body.timed_out as boolean,
      };
    } catch (error) {
      this.logger.error('User upload search failed', error);
      throw error;
    }
  }

  getClient(): Client {
    return this.client;
  }
}
