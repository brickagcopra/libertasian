import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

const mockSearchParams: { group?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockSearchParams,
}));

const mockUseDocuments = jest.fn();
jest.mock('@/features/documents/hooks/use-documents', () => ({
  useDocuments: (...args: unknown[]) => mockUseDocuments(...args),
}));

jest.mock('@/hooks/use-network-state', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true, type: 'wifi' }),
}));

jest.mock('@/features/study/hooks/use-bar-subjects', () => ({
  useBarSubjects: () => ({
    data: [
      { code: 'criminal_law', name: 'Criminal Law', documentCount: 12 },
      { code: 'taxation', name: 'Taxation', documentCount: 0 },
    ],
  }),
}));

import { router } from 'expo-router';
import DocumentsRoute from '@/app/documents/index';
import { setEntitled, setFreeTier } from '@/features/entitlements/test-helpers';

beforeEach(() => {
  jest.clearAllMocks();
  delete mockSearchParams.group;
});

function lastFilters(): Record<string, unknown> {
  const calls = mockUseDocuments.mock.calls;
  return calls[calls.length - 1]![0] as Record<string, unknown>;
}

function noopPage<T>(data: T[]) {
  return {
    data: { pages: [{ data, meta: { hasNext: false, nextCursor: null, limit: 20, total: data.length } }] },
    isLoading: false,
    isFetching: false,
    isFetchingNextPage: false,
    isRefetching: false,
    hasNextPage: false,
    fetchNextPage: jest.fn(),
    refetch: jest.fn(),
  };
}

describe('DocumentsRoute (Phase 2 LibraryScreen)', () => {
  it('renders the redesigned Library screen with category filter chips', () => {
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getAllByText, getByText } = render(<DocumentsRoute />);

    // Title appears twice (header + bottom tab label) — assert it renders.
    expect(getAllByText('Library').length).toBeGreaterThanOrEqual(1);
    // Filter chips from LIBRARY_GROUPS
    expect(getByText('All')).toBeTruthy();
    expect(getByText('SC Issuances')).toBeTruthy();
    expect(getByText('Statutes')).toBeTruthy();
  });

  it('renders the redesigned search field as a controlled TextInput', () => {
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getByPlaceholderText } = render(<DocumentsRoute />);
    expect(getByPlaceholderText('Search titles of cases, statutes & issuances')).toBeTruthy();
  });

  it('does not render the design-sample "Pack of the week" banner', () => {
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { queryByText } = render(<DocumentsRoute />);
    expect(queryByText('Pack of the week')).toBeNull();
  });

  it('sends concrete document types for a chip, never the abstract classes', () => {
    setEntitled();
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getByText } = render(<DocumentsRoute />);
    fireEvent.press(getByText('SC Issuances'));
    expect(lastFilters()['documentTypes']).toEqual(
      expect.arrayContaining(['oca_circular', 'bar_matter', 'administrative_matter']),
    );
    fireEvent.press(getByText('Jurisprudence'));
    expect(lastFilters()['documentTypes']).toEqual(['decision']);
  });

  it('preselects the chip named by the ?group= deep link', () => {
    setEntitled();
    mockSearchParams.group = 'jurisprudence';
    mockUseDocuments.mockReturnValue(noopPage([]));
    render(<DocumentsRoute />);
    expect(lastFilters()['documentTypes']).toEqual(['decision']);
  });

  it('filters by court using the stored display text', () => {
    setEntitled();
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getByLabelText, getByText } = render(<DocumentsRoute />);
    fireEvent.press(getByLabelText("Filter"));
    fireEvent.press(getByText('Supreme Court'));
    expect(lastFilters()['court']).toBe('Supreme Court');
  });

  it('offers only bar subjects that tag at least one document', () => {
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getByLabelText, getByText, queryByText } = render(<DocumentsRoute />);
    fireEvent.press(getByLabelText("Filter"));
    expect(getByText('Criminal Law')).toBeTruthy();
    expect(queryByText('Taxation')).toBeNull();
  });

  it('groups documents into sections by document type', () => {
    mockUseDocuments.mockReturnValue(
      noopPage([
        {
          id: 'doc1',
          title: 'People v. Santos',
          shortTitle: 'Santos Case',
          documentType: 'supreme_court_decision',
          court: 'SUPREME_COURT',
          grNo: 'G.R. No. 12345',
          citationText: null,
          promulgationDate: '2024-01-15',
          sectionCount: 5,
          hasDigest: false,
        },
        {
          id: 'doc2',
          title: 'Republic Act No. 11313',
          shortTitle: 'Safe Spaces Act',
          documentType: 'republic_act',
          court: null,
          grNo: null,
          citationText: 'R.A. No. 11313',
          promulgationDate: '2019-04-17',
          sectionCount: 12,
          hasDigest: true,
        },
      ]),
    );
    const { getByText } = render(<DocumentsRoute />);
    expect(getByText('People v. Santos')).toBeTruthy();
    expect(getByText('Republic Act No. 11313')).toBeTruthy();
  });

  it('navigates to /reader/:id on item press', () => {
    mockUseDocuments.mockReturnValue(
      noopPage([
        {
          id: 'doc1',
          title: 'Test Case',
          shortTitle: null,
          documentType: 'supreme_court_decision',
          court: null,
          grNo: null,
          citationText: null,
          promulgationDate: null,
          sectionCount: 0,
          hasDigest: false,
        },
      ]),
    );
    const { getByText } = render(<DocumentsRoute />);
    fireEvent.press(getByText('Test Case'));
    expect(router.push).toHaveBeenCalledWith('/reader/doc1');
  });

  it('shows the empty section when no documents are returned', () => {
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getByText } = render(<DocumentsRoute />);
    expect(getByText('No documents')).toBeTruthy();
  });

  it('exposes the camera Scan FAB to an account that can scan', () => {
    setEntitled();
    mockUseDocuments.mockReturnValue(noopPage([]));
    const { getByLabelText } = render(<DocumentsRoute />);
    expect(getByLabelText('Scan a document')).toBeTruthy();
  });

  describe('free tier', () => {
    beforeEach(() => {
      setFreeTier();
      mockUseDocuments.mockReturnValue(noopPage([]));
    });

    it('omits the paid Jurisprudence and Bar Q&A chips', () => {
      const { queryByText, getByText } = render(<DocumentsRoute />);
      expect(queryByText('Jurisprudence')).toBeNull();
      expect(queryByText('Bar Q&A')).toBeNull();
      expect(getByText('SC Issuances')).toBeTruthy();
    });

    it('falls back to All when a deep link names a paid group', () => {
      mockSearchParams.group = 'jurisprudence';
      render(<DocumentsRoute />);
      expect(lastFilters()['documentTypes']).toBeUndefined();
    });

    it('removes the Scan FAB entirely', () => {
      const { queryByLabelText } = render(<DocumentsRoute />);
      expect(queryByLabelText('Scan a document')).toBeNull();
    });

    it('keeps the Library itself open — the free codals live here', () => {
      // The corpus browser is NOT gated. Hiding it would take the free
      // statutory corpus with it, which is the whole point of the tier.
      const { getByText } = render(<DocumentsRoute />);
      expect(getByText('No documents')).toBeTruthy();
    });

    it('puts nothing in its place — no lock, no prompt, no price', () => {
      const { queryByText } = render(<DocumentsRoute />);
      for (const word of ['Upgrade', 'Locked', 'Pro', 'Plan', 'Premium', 'libertasian.com']) {
        expect(queryByText(word)).toBeNull();
      }
    });
  });
});
