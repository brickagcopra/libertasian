import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { SearchResultItem } from '@/features/search/types';

let mockParams: Record<string, string | undefined> = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));

// The real component streams an AI answer; these tests only need to know it
// was handed the submitted question.
jest.mock('@/features/search/components/ai-summary-results', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    AiSummaryResults: ({ query }: { query: string }) => <Text>{`AI answer for: ${query}`}</Text>,
  };
});

const mockUseSearch = jest.fn();
jest.mock('@/features/search/hooks/use-search', () => ({
  useSearch: (...args: unknown[]) => mockUseSearch(...args),
}));

jest.mock('@/features/search/hooks/use-search-history', () => ({
  useSearchHistory: () => ({
    history: [],
    addEntry: jest.fn(),
    removeEntry: jest.fn(),
    clearHistory: jest.fn(),
  }),
}));

jest.mock('@/features/documents/hooks/use-recently-viewed', () => ({
  useRecentlyViewed: () => ({ recentlyViewed: [] }),
}));

const mockGenerateDigest = jest.fn();
jest.mock('@/features/digests/hooks/use-digests', () => ({
  useGenerateDigest: () => ({ mutateAsync: mockGenerateDigest, isPending: false }),
}));

const mockUseDigestCount = jest.fn();
jest.mock('@/features/search/hooks/use-search-digests', () => ({
  useDigestCount: (...args: unknown[]) => mockUseDigestCount(...args),
  useSearchDigests: () => ({ data: undefined, isLoading: false, error: null }),
}));

import { router } from 'expo-router';
import SearchRoute from '@/app/(tabs)/search';
import { setEntitled, setFreeTier } from '@/features/entitlements/test-helpers';

const SEARCH_PLACEHOLDER = 'Search cases, articles, statutes…';

/**
 * The API sets the OpenSearch `_id` to `section_id ?? document_id`
 * (opensearch.service.ts:511), so a section-level hit — the common case — has
 * an `id` that is NOT a legal document id. Every fixture here reproduces that.
 */
const sectionHit: SearchResultItem = {
  id: 'section-aaa',
  score: 9.1,
  source: {
    document_id: 'doc-aaa',
    title: 'People v. Reyes',
    short_title: 'People v. Reyes',
    citation_text: 'G.R. No. 123456',
    document_type: 'decision',
    is_official: true,
    is_published: true,
    created_at: '2024-01-01T00:00:00Z',
    section_id: 'section-aaa',
  },
};

function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

function renderWithQuery() {
  const utils = render(<SearchRoute />, { wrapper: createWrapper() });
  const input = utils.getByPlaceholderText(SEARCH_PLACEHOLDER);
  fireEvent.changeText(input, 'reyes');
  fireEvent(input, 'submitEditing');
  return utils;
}

describe('SearchRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    // The generate affordance is entitlement-gated, so a test that expects to
    // find it has to say which account it is standing in.
    setEntitled();
    mockUseDigestCount.mockReturnValue({ data: undefined, isLoading: false, error: null });
    mockUseSearch.mockReturnValue({ data: { data: [sectionHit] }, isLoading: false });
  });

  /**
   * Free `digestsPerMonth` is 0, so this button 402s on every tap. A visible
   * control that refuses when pressed is what got build 23 rejected under
   * App Store 3.1.1 — the control is omitted, not disabled.
   */
  describe('free tier', () => {
    beforeEach(() => {
      setFreeTier();
    });

    it('offers no Generate digest action on a result', () => {
      const { queryByLabelText } = renderWithQuery();
      expect(queryByLabelText('Generate digest')).toBeNull();
    });

    it('still lists the result — the document itself is readable', () => {
      const { getByText } = renderWithQuery();
      expect(getByText('People v. Reyes')).toBeTruthy();
    });

    it('puts nothing in the place of the action', () => {
      const { queryByText } = renderWithQuery();
      for (const word of ['Locked', 'Upgrade', 'Pro', 'Plan', 'Premium']) {
        expect(queryByText(word)).toBeNull();
      }
    });
  });

  it('opens the reader with the legal document id, not the OpenSearch section id', () => {
    const { getByText } = renderWithQuery();

    fireEvent.press(getByText('People v. Reyes'));

    expect(router.push).toHaveBeenCalledWith('/reader/doc-aaa');
    expect(router.push).not.toHaveBeenCalledWith('/reader/section-aaa');
  });

  it('generates a digest against the legal document id', () => {
    const { getByLabelText } = renderWithQuery();

    fireEvent.press(getByLabelText('Generate digest'));

    const [, , buttons] = (Alert.alert as jest.Mock).mock.calls[0] as [
      string,
      string,
      { text: string; onPress?: () => void }[],
    ];
    buttons.find((b) => b.text === 'Generate')?.onPress?.();

    expect(mockGenerateDigest).toHaveBeenCalledWith({
      legalDocumentId: 'doc-aaa',
      digestType: 'case_digest',
    });
  });

  // The Digests tab searches the case-digest corpus by TEXT now. It used to be
  // fed the ids of whatever documents the full-text arm returned, which meant a
  // digest was only reachable if its source decision ranked for the same query.
  it('feeds the digests tab the query string, not document ids', () => {
    renderWithQuery();

    expect(mockUseDigestCount).toHaveBeenLastCalledWith('reyes', true);
  });

  describe('Ask mode (Home CTA and subject chips)', () => {
    const ASK_PLACEHOLDER = 'Describe your legal concern…';

    it('opens on the AI tab with general starter questions from the plain CTA', () => {
      mockParams = { ask: '1', n: '1' };
      const { getByPlaceholderText, getByText } = render(<SearchRoute />, {
        wrapper: createWrapper(),
      });

      expect(getByPlaceholderText(ASK_PLACEHOLDER)).toBeTruthy();
      expect(getByText('Try asking')).toBeTruthy();
      expect(
        getByText('My employer dismissed me without notice. What are my rights?'),
      ).toBeTruthy();
    });

    it('gives the concern a tall wrapping box, but keeps keyword search one line', () => {
      mockParams = { ask: '1', n: '1' };
      const ask = render(<SearchRoute />, { wrapper: createWrapper() });
      const askInput = ask.getByPlaceholderText(ASK_PLACEHOLDER);
      expect(askInput.props.multiline).toBe(true);
      // Return must still submit, not insert a newline.
      expect(askInput.props.submitBehavior).toBe('blurAndSubmit');
      ask.unmount();

      mockParams = {};
      const plain = render(<SearchRoute />, { wrapper: createWrapper() });
      expect(plain.getByPlaceholderText(SEARCH_PLACEHOLDER).props.multiline).toBe(false);
    });

    it('keeps the subject pill visible while a concern is being typed', () => {
      mockParams = { ask: '1', subject: 'criminal_law', n: '9' };
      const { getByPlaceholderText, getByLabelText, queryByText } = render(<SearchRoute />, {
        wrapper: createWrapper(),
      });
      fireEvent.changeText(getByPlaceholderText(ASK_PLACEHOLDER), 'Can I sue for cyber libel?');

      // Starters are gone once typing starts, but the filter is still shown.
      expect(queryByText('Try asking')).toBeNull();
      expect(getByLabelText('Remove Criminal Law filter')).toBeTruthy();
    });

    it('streams an AI answer when a typed concern is submitted', () => {
      mockParams = { ask: '1', n: '1' };
      const { getByPlaceholderText, getByText } = render(<SearchRoute />, {
        wrapper: createWrapper(),
      });
      const input = getByPlaceholderText(ASK_PLACEHOLDER);
      fireEvent.changeText(input, 'Can my landlord evict me without notice?');
      fireEvent(input, 'submitEditing');

      expect(getByText('AI answer for: Can my landlord evict me without notice?')).toBeTruthy();
    });

    it('asks a starter question on tap', () => {
      mockParams = { ask: '1', subject: 'labor_law', n: '2' };
      const { getByText } = render(<SearchRoute />, { wrapper: createWrapper() });

      fireEvent.press(getByText('What are the just causes for dismissing an employee?'));

      expect(
        getByText('AI answer for: What are the just causes for dismissing an employee?'),
      ).toBeTruthy();
    });

    it('filters full-text search by the chosen subject until the pill is removed', () => {
      mockParams = { ask: '1', subject: 'criminal_law', n: '3' };
      const { getByText, getByLabelText, getByPlaceholderText } = render(<SearchRoute />, {
        wrapper: createWrapper(),
      });

      expect(getByText('Criminal Law')).toBeTruthy();
      expect(getByText('What is the difference between estafa and theft?')).toBeTruthy();

      const input = getByPlaceholderText(ASK_PLACEHOLDER);
      fireEvent.changeText(input, 'estafa');
      fireEvent(input, 'submitEditing');
      expect(mockUseSearch).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: 'estafa', barSubject: 'criminal_law' }),
        true,
      );

      fireEvent.press(getByLabelText('Remove Criminal Law filter'));
      expect(mockUseSearch.mock.lastCall?.[0]).not.toHaveProperty('barSubject');
    });

    it('ignores an unknown subject code instead of sending it to the API', () => {
      mockParams = { ask: '1', subject: 'mercantile_law', n: '4' };
      const { getByPlaceholderText } = render(<SearchRoute />, { wrapper: createWrapper() });
      const input = getByPlaceholderText(ASK_PLACEHOLDER);
      fireEvent.changeText(input, 'carrier');
      fireEvent(input, 'submitEditing');

      expect(mockUseSearch.mock.lastCall?.[0]).not.toHaveProperty('barSubject');
    });
  });
});
