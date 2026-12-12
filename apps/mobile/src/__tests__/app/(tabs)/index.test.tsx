import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

const mockAuthUser = {
  id: 'u1',
  fullName: 'Juan Cruz',
  email: 'juan@libertasian.com',
  emailVerified: true,
  mfaEnabled: false,
  organizationRole: 'member' as const,
  organizationId: 'org1',
  userRole: null,
  createdAt: '2024-01-15T00:00:00Z',
};

jest.mock('@/providers/auth-provider', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    signIn: jest.fn(),
    signOut: jest.fn(),
    isAuthenticated: true,
    isLoading: false,
    setUser: jest.fn(),
  }),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

const mockUseHomeFeed = jest.fn();
jest.mock('@/features/home/hooks/use-home-feed', () => ({
  useHomeFeed: () => mockUseHomeFeed(),
}));

const mockUseStudyStats = jest.fn();
jest.mock('@/features/study/hooks/use-study-sessions', () => ({
  useStudyStats: () => mockUseStudyStats(),
}));

import { router } from 'expo-router';
import HomeRoute from '@/app/(tabs)/index';

const seededFeed = {
  todaysBrief: [
    {
      id: 'brief-1',
      kind: 'digest' as const,
      category: 'CASE DIGEST',
      headline: 'Briefed: People v. Santos',
      minutes: 4,
    },
  ],
  forYou: [
    {
      id: 'digest-1',
      kind: 'digest' as const,
      category: 'CASE DIGEST',
      headline: 'Digest of Agabon v. NLRC',
      minutes: 3,
    },
    {
      id: 'doc-article-1',
      kind: 'document' as const,
      category: 'ARTICLE',
      headline: 'Right to be Forgotten',
      minutes: 6,
      byline: 'LIBERTASIAN Editorial',
    },
  ],
  nextCursor: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUseStudyStats.mockReturnValue({ data: undefined });
  mockUseHomeFeed.mockReturnValue({
    data: seededFeed,
    isLoading: false,
    isError: false,
  });
});

describe('HomeRoute', () => {
  it('shows no streak strip until study stats load — never a placeholder number', () => {
    const { queryByText } = render(<HomeRoute />);
    expect(queryByText('Study streak')).toBeNull();
    expect(queryByText(/12 days/)).toBeNull();
  });

  it('shows the real streak from /study/stats', () => {
    mockUseStudyStats.mockReturnValue({
      data: {
        streak: { current: 3, longest: 9, totalStudyDays: 20, lastStudyDate: null },
        totalSessions: 0,
        totalStudyTimeSecs: 0,
        subjectBreakdown: [],
      },
    });
    const { getByText } = render(<HomeRoute />);
    expect(getByText('Study streak')).toBeTruthy();
    expect(getByText(/3 days/)).toBeTruthy();
    expect(getByText('Best: 9 days')).toBeTruthy();
  });

  it('renders the redesigned home greeting with the user first name', () => {
    const { getByText } = render(<HomeRoute />);
    expect(getByText(/^Hi, Juan\./)).toBeTruthy();
  });

  it('falls back to a generic greeting when no user is loaded', () => {
    (mockAuthUser as Record<string, unknown>).fullName = '';
    const { getByText } = render(<HomeRoute />);
    expect(getByText(/^Welcome back\./)).toBeTruthy();
    (mockAuthUser as Record<string, unknown>).fullName = 'Juan Cruz';
  });

  it("renders today's brief headline from the API response", () => {
    const { getByText } = render(<HomeRoute />);
    expect(getByText('Briefed: People v. Santos')).toBeTruthy();
    // Eyebrow is built from the brief item's minutes — verify wiring.
    expect(getByText("Today's brief · 4 min")).toBeTruthy();
  });

  it('routes a digest feed item to /digest/:id', () => {
    const { getByText } = render(<HomeRoute />);
    fireEvent.press(getByText('Digest of Agabon v. NLRC'));
    expect(router.push).toHaveBeenCalledWith('/digest/digest-1');
  });

  it('routes a document feed item to /reader/:id (kind discriminator)', () => {
    const { getByText } = render(<HomeRoute />);
    fireEvent.press(getByText('Right to be Forgotten'));
    expect(router.push).toHaveBeenCalledWith('/reader/doc-article-1');
  });

  it('routes "See all" to the digests tab', () => {
    const { getByText } = render(<HomeRoute />);
    fireEvent.press(getByText('See all'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/digests');
  });

  it('routes the search entry affordance to the search tab', () => {
    const { getByText } = render(<HomeRoute />);
    fireEvent.press(getByText('Search cases, codals, digests…'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/search');
  });

  it('routes "What is your legal concern?" into Ask mode (AI answer) with no subject', () => {
    const { getByText } = render(<HomeRoute />);
    fireEvent.press(getByText('What is your legal concern?'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/search',
      params: expect.objectContaining({ ask: '1', n: expect.any(String) }),
    });
    const [href] = (router.push as jest.Mock).mock.lastCall as [{ params: object }];
    expect(href.params).not.toHaveProperty('subject');
  });

  it('routes a subject chip into Ask mode with its shared bar-subject code', () => {
    const { getByText } = render(<HomeRoute />);
    for (const label of ['Criminal Law', 'Taxation', 'Labor Law']) {
      expect(getByText(label)).toBeTruthy();
    }
    fireEvent.press(getByText('Taxation'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/search',
      params: expect.objectContaining({ ask: '1', subject: 'taxation_law' }),
    });
  });

  it('omits the brief "Skip" button when it has no handler', () => {
    const { queryByText } = render(<HomeRoute />);
    expect(queryByText('Skip')).toBeNull();
  });

  it('routes the brief CTA to the brief item route', () => {
    // Brief item is a digest in our fixture, so the CTA must route to /digest/:id.
    const { getByText } = render(<HomeRoute />);
    fireEvent.press(getByText('Read brief →'));
    expect(router.push).toHaveBeenCalledWith('/digest/brief-1');
  });

  // Loading and error must BOTH keep the full screen mounted. Every tab route
  // hides the native tab bar, so HomeScreen's own TabBar is the only
  // navigation in the app — a bare spinner or error card here strands the
  // user (the App Store 2.1(a) rejection of build 19).
  it('renders the screen with an empty feed — and a usable tab bar — while the feed is in flight', () => {
    mockUseHomeFeed.mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    const { getByText, getByLabelText, queryByText } = render(<HomeRoute />);

    expect(getByText(/^Hi, Juan\./)).toBeTruthy();
    expect(getByLabelText('Search')).toBeTruthy();
    // No fixture items leak in while the request is still in flight.
    expect(queryByText('Right to be Forgotten')).toBeNull();
  });

  it('keeps the tab bar navigable while the feed is in flight', () => {
    mockUseHomeFeed.mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    const { getByLabelText } = render(<HomeRoute />);

    fireEvent.press(getByLabelText('Digests'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/digests');
  });

  it('renders the screen with an empty feed when the API errors out', () => {
    mockUseHomeFeed.mockReturnValueOnce({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    const { getByText, getByLabelText, queryByText } = render(<HomeRoute />);
    // Greeting still mounts (the screen stays usable on error).
    expect(getByText(/^Hi, Juan\./)).toBeTruthy();
    expect(getByLabelText('Read')).toBeTruthy();
    // No fixture items leak in — the API-only seam is tight.
    expect(queryByText('Right to be Forgotten')).toBeNull();
  });
});
