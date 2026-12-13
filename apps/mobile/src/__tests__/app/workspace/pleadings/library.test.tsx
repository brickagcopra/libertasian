import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null }, router: { push: (...a: unknown[]) => mockPush(...a) } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const mockUsePracticeAreas = jest.fn();
jest.mock('@/features/pleadings/hooks/use-pleadings', () => ({
  usePracticeAreas: () => mockUsePracticeAreas(),
}));

import SkillLibraryScreen from '@/app/workspace/pleadings/library';

const catalog = {
  groups: [
    { key: 'core', label: 'Core & Personal Practice' },
    { key: 'business', label: 'Business, Finance & Regulatory' },
    { key: 'specialized', label: 'Specialized & Emerging' },
  ],
  areas: [
    { key: 'labor', label: 'Labor & Employment', group: 'core', description: 'NLRC filings', templateCount: 11 },
    { key: 'tax', label: 'Taxation', group: 'business', description: 'BIR protests', templateCount: 11 },
    { key: 'ip', label: 'Intellectual Property', group: 'specialized', description: 'Marks', templateCount: 0 },
  ],
};

describe('SkillLibraryScreen', () => {
  beforeEach(() => mockPush.mockReset());

  it('groups areas and hides areas without skills', () => {
    mockUsePracticeAreas.mockReturnValue({ data: catalog, isLoading: false, error: null, refetch: jest.fn() });
    const { getByText, queryByText } = render(<SkillLibraryScreen />);
    expect(getByText('Core & Personal Practice')).toBeTruthy();
    expect(getByText('Taxation')).toBeTruthy();
    expect(queryByText('Intellectual Property')).toBeNull();
    expect(queryByText('Specialized & Emerging')).toBeNull();
  });

  it('opens the create screen filtered to the tapped area', () => {
    mockUsePracticeAreas.mockReturnValue({ data: catalog, isLoading: false, error: null, refetch: jest.fn() });
    const { getByLabelText } = render(<SkillLibraryScreen />);
    fireEvent.press(getByLabelText('Labor & Employment, 11 skills'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/workspace/pleadings/create',
      params: { area: 'labor' },
    });
  });

  it('offers a retry when the catalog fails to load', () => {
    const refetch = jest.fn();
    mockUsePracticeAreas.mockReturnValue({ data: undefined, isLoading: false, error: new Error('x'), refetch });
    const { getByText } = render(<SkillLibraryScreen />);
    fireEvent.press(getByText('Try again'));
    expect(refetch).toHaveBeenCalled();
  });
});
