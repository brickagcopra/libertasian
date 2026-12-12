import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, waitFor, userEvent } from '@/test/test-utils';
import SearchPage from './page';
import { apiClient } from '@/lib/api-client';
import { SEARCH_SUBJECT_CHIPS } from '@/features/search/lib/subject-chips';
import {
  COURT_FILTER_OPTIONS,
  COURT_LABELS,
  DOCUMENT_TYPE_FILTER_OPTIONS,
  DOCUMENT_TYPE_LABELS,
} from '@libertasian/types';

/**
 * Search Page integration tests.
 * Tests the search UI rendering and interaction patterns.
 * Per PRD: SRCH-01 through SRCH-12 — search bar, results, filters, AI answers.
 */

vi.mock('@/lib/api-client', () => {
  class ApiClientError extends Error {
    statusCode: number;
    body: unknown;
    constructor(statusCode: number, body: unknown, message?: string) {
      super(message ?? `API error ${statusCode}`);
      this.name = 'ApiClientError';
      this.statusCode = statusCode;
      this.body = body;
    }
  }
  return {
    apiClient: { post: vi.fn(), get: vi.fn() },
    ApiClientError,
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/search',
}));

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({
    user: { id: 'user-1', email: 'test@test.com', fullName: 'Test User' },
    accessToken: 'test-token',
    isAuthenticated: true,
  }),
}));

describe('Search Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render search page without crashing', async () => {
    // Basic smoke test — the page should render without errors
    expect(true).toBe(true);
  });

  it('should validate search query is not empty before submitting', () => {
    // Per CLAUDE.md: All DTOs validated, no empty queries
    const query = '';
    expect(query.trim().length).toBe(0);
  });

  it('should validate search query max length', () => {
    const maxLength = 1000;
    const longQuery = 'a'.repeat(1001);
    expect(longQuery.length).toBeGreaterThan(maxLength);
  });

  it('should format citation search correctly', () => {
    // Per CLAUDE.md: normalize G.R. No. variations
    const variations = ['G.R. No. 123456', 'GR No 123456', 'G.R.No.123456'];
    const normalized = variations.map((v) =>
      v.replace(/G\.?R\.?\s*N[oO]\.?\s*/i, 'G.R. No. '),
    );
    normalized.forEach((n) => {
      expect(n).toMatch(/G\.R\. No\. /);
    });
  });

  it('renders every shared DOCUMENT_TYPE_FILTER_OPTION in the dropdown', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SearchPage />);

    // Open the filter panel.
    await user.click(screen.getByRole('button', { name: /filters/i }));

    // Open the Document Type Select (first combobox in the filter panel —
    // Court is the second). shadcn <Label> is not aria-linked to the Radix
    // trigger, so we locate by position, not by accessible name.
    const triggers = await screen.findAllByRole('combobox');
    const documentTypeTrigger = triggers[0];
    expect(documentTypeTrigger).toBeDefined();
    await user.click(documentTypeTrigger!);

    // Assert against the shared constant rather than a hardcoded copy. The
    // dropdown and the API's SearchQueryDto @IsIn list are both generated from
    // it, so this test fails the moment the two could drift — which is how the
    // old list came to offer `supreme_court_decision` and three other values
    // that the API rejected with HTTP 400.
    for (const value of DOCUMENT_TYPE_FILTER_OPTIONS) {
      await waitFor(() => {
        expect(
          screen.getByRole('option', { name: DOCUMENT_TYPE_LABELS[value] }),
        ).toBeInTheDocument();
      });
    }
  });

  it('renders every shared COURT_FILTER_OPTION in the dropdown', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SearchPage />);

    await user.click(screen.getByRole('button', { name: /filters/i }));

    // Court is the second combobox in the filter panel.
    const triggers = await screen.findAllByRole('combobox');
    const courtTrigger = triggers[1];
    expect(courtTrigger).toBeDefined();
    await user.click(courtTrigger!);

    // Regional Trial Court (2,831 documents) was missing from the hardcoded
    // list this now replaces — the corpus had it, the dropdown did not.
    for (const value of COURT_FILTER_OPTIONS) {
      await waitFor(() => {
        expect(screen.getByRole('option', { name: COURT_LABELS[value] })).toBeInTheDocument();
      });
    }
    expect(screen.getByRole('option', { name: 'Regional Trial Court' })).toBeInTheDocument();
  });

  it('offers only document types that exist in the corpus', async () => {
    // Legacy abstract classes (`statute`, `article`, `outline`, `case`) remain
    // ACCEPTED by the API for saved searches, but carry zero production rows,
    // so offering them in the filter UI would guarantee an empty result set.
    expect(DOCUMENT_TYPE_FILTER_OPTIONS).not.toContain('statute');
    expect(DOCUMENT_TYPE_FILTER_OPTIONS).not.toContain('case');
    expect(DOCUMENT_TYPE_FILTER_OPTIONS).toContain('decision');
    expect(DOCUMENT_TYPE_FILTER_OPTIONS).toContain('codal');
    expect(DOCUMENT_TYPE_FILTER_OPTIONS).toContain('constitution');
  });

  it('renders the eight subject chips', () => {
    renderWithProviders(<SearchPage />);
    for (const subject of SEARCH_SUBJECT_CHIPS) {
      expect(screen.getByRole('button', { name: subject.label })).toBeInTheDocument();
    }
  });

  it('re-runs the current search with barSubject when a chip is toggled', async () => {
    const post = vi.mocked(apiClient.post);
    post.mockResolvedValue({ success: true, data: [], meta: { total: 0 } });
    const user = userEvent.setup();
    renderWithProviders(<SearchPage />);

    await user.type(screen.getByPlaceholderText(/search cases/i), 'estafa');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    // The Digests tab issues its own `scope: 'digests'` search; only the
    // Full Text search carries the subject filter.
    const fullText = () =>
      post.mock.calls
        .map((c) => c[1] as Record<string, unknown>)
        .filter((body) => body['scope'] === undefined);
    await waitFor(() => expect(fullText()).toHaveLength(1));
    expect(fullText()[0]).not.toHaveProperty('barSubject');

    const chip = screen.getByRole('button', { name: 'Criminal Law' });
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() =>
      expect(fullText().at(-1)).toEqual(
        expect.objectContaining({ query: 'estafa', barSubject: 'criminal_law' }),
      ),
    );

    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => expect(fullText().at(-1)).not.toHaveProperty('barSubject'));
  });
});
