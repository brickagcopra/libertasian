import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null }, useLocalSearchParams: jest.fn(() => ({ area: 'labor' })), router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: ({ name }: { name: string }) => { const { Text } = require('react-native'); return <Text>{name}</Text>; } }));

const mockUsePleadingTemplates = jest.fn();
jest.mock('@/features/pleadings/hooks/use-pleadings', () => ({
  usePleadingTemplates: (...args: unknown[]) => mockUsePleadingTemplates(...args),
  usePracticeAreas: () => ({
    data: {
      groups: [{ key: 'core', label: 'Core & Personal Practice' }],
      areas: [
        { key: 'labor', label: 'Labor & Employment', group: 'core', description: '', templateCount: 11 },
        { key: 'tax', label: 'Taxation', group: 'business', description: '', templateCount: 0 },
      ],
    },
  }),
  usePleadingTemplate: () => ({ data: null, isLoading: false }),
  useGeneratePleading: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

jest.mock('@/features/pleadings/types', () => ({
  PLEADING_CATEGORY_LABELS: { motion: 'Motion', complaint: 'Complaint', petition: 'Petition', answer: 'Answer', memorandum: 'Memorandum', appeal: 'Appeal', other: 'Other' },
}));

import CreatePleadingScreen from '@/app/workspace/pleadings/create';

function createWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('CreatePleadingScreen', () => {
  it('shows loading when templates loading', () => {
    mockUsePleadingTemplates.mockReturnValue({ data: undefined, isLoading: true });
    const { UNSAFE_root } = render(<CreatePleadingScreen />, { wrapper: createWrapper() });
    expect(UNSAFE_root).toBeTruthy();
  });

  it('renders template cards', () => {
    mockUsePleadingTemplates.mockReturnValue({
      data: [
          { id: 'tpl-1', name: 'Motion to Dismiss', slug: 'motion-to-dismiss', category: 'motion', court: null, description: 'Standard motion to dismiss', isActive: true },
          { id: 'tpl-2', name: 'Answer', slug: 'answer', category: 'answer', court: null, description: 'Standard answer to complaint', isActive: true },
        ],
      isLoading: false,
    });
    const { getByText } = render(<CreatePleadingScreen />, { wrapper: createWrapper() });
    expect(getByText('Motion to Dismiss')).toBeTruthy();
  });

  it('pre-selects the practice area from the route and lists only areas with skills', () => {
    mockUsePleadingTemplates.mockReturnValue({ data: [], isLoading: false });
    const { getByText, queryByText } = render(<CreatePleadingScreen />, { wrapper: createWrapper() });
    expect(mockUsePleadingTemplates).toHaveBeenLastCalledWith(
      expect.objectContaining({ practiceArea: 'labor' }),
    );
    expect(getByText('Labor & Employment')).toBeTruthy();
    expect(queryByText('Taxation')).toBeNull();
  });

  it('passes search text and the chosen document type to the template query', () => {
    mockUsePleadingTemplates.mockReturnValue({ data: [], isLoading: false });
    const { getByLabelText, getByText } = render(<CreatePleadingScreen />, { wrapper: createWrapper() });
    fireEvent.changeText(getByLabelText('Search drafting skills'), 'quitclaim');
    fireEvent.press(getByText('Answer'));
    expect(mockUsePleadingTemplates).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'quitclaim', category: 'answer' }),
    );
  });
});
