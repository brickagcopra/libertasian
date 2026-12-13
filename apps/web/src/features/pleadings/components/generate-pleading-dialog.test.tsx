import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const mockMutateAsync = vi.fn();
const mockReset = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

let mockTemplates: unknown[] = [
  { id: 't1', name: 'Motion to Dismiss', description: 'Standard MTD', category: 'civil', court: 'RTC' },
  { id: 't2', name: 'Complaint', description: 'Civil complaint', category: 'civil', court: null },
];
let mockSelectedTemplate: unknown = null;
const mockTemplatesHook = vi.fn();
const mockCatalog = {
  groups: [
    { key: 'core', label: 'Core & Personal Practice' },
    { key: 'business', label: 'Business, Finance & Regulatory' },
  ],
  areas: [
    { key: 'labor', label: 'Labor & Employment', group: 'core', description: '', templateCount: 11 },
    { key: 'tax', label: 'Taxation', group: 'business', description: '', templateCount: 12 },
  ],
};

vi.mock('../hooks/use-pleadings', () => ({
  usePleadingTemplates: (filters: unknown) => {
    mockTemplatesHook(filters);
    return { data: { data: mockTemplates }, isLoading: false };
  },
  usePracticeAreas: () => ({ data: mockCatalog }),
  usePleadingTemplate: () => ({
    data: mockSelectedTemplate,
  }),
  useGeneratePleading: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
    error: null,
    reset: mockReset,
  }),
}));

vi.mock('../types', () => ({
  PLEADING_CATEGORY_LABELS: {
    civil: 'Civil',
    criminal: 'Criminal',
    labor: 'Labor',
  },
}));

import { GeneratePleadingDialog } from './generate-pleading-dialog';

describe('GeneratePleadingDialog', () => {
  const defaultProps = {
    open: true,
    onClose: vi.fn(),
  };

  beforeEach(() => {
    mockMutateAsync.mockReset();
    mockReset.mockReset();
    mockPush.mockReset();
    defaultProps.onClose.mockReset();
    mockSelectedTemplate = null;
    mockTemplatesHook.mockReset();
    mockTemplates = [
      { id: 't1', name: 'Motion to Dismiss', description: 'Standard MTD', category: 'civil', court: 'RTC' },
      { id: 't2', name: 'Complaint', description: 'Civil complaint', category: 'civil', court: null },
    ];
  });

  it('renders nothing when open is false', () => {
    const { container } = render(
      <GeneratePleadingDialog open={false} onClose={vi.fn()} />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders template selection step', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('Choose a Drafting Skill')).toBeInTheDocument();
  });

  it('renders templates list', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('Motion to Dismiss')).toBeInTheDocument();
    expect(screen.getByText('Complaint')).toBeInTheDocument();
  });

  it('renders category filter dropdown', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('All Categories')).toBeInTheDocument();
    // 'Civil' appears in both the <option> and template category badges
    const civilTexts = screen.getAllByText('Civil');
    expect(civilTexts.length).toBeGreaterThanOrEqual(1);
  });

  it('shows template descriptions', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('Standard MTD')).toBeInTheDocument();
  });

  it('renders Cancel button on template step', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('shows no templates message when list is empty', () => {
    mockTemplates = [];
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('No drafting skills match these filters.')).toBeInTheDocument();
  });

  it('shows court info for templates with court', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    expect(screen.getByText('RTC')).toBeInTheDocument();
  });

  it('groups practice areas with their skill counts', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    const select = screen.getByLabelText('Practice area');
    expect(select.querySelector('optgroup[label="Core & Personal Practice"]')).not.toBeNull();
    expect(screen.getByText('Labor & Employment (11)')).toBeInTheDocument();
  });

  it('pre-selects the initial practice area and filters by it', () => {
    render(<GeneratePleadingDialog {...defaultProps} initialPracticeArea="tax" />);
    expect(screen.getByLabelText('Practice area')).toHaveValue('tax');
    expect(mockTemplatesHook).toHaveBeenLastCalledWith(
      expect.objectContaining({ practiceArea: 'tax' }),
    );
  });

  it('passes search text to the template query', () => {
    render(<GeneratePleadingDialog {...defaultProps} />);
    fireEvent.change(screen.getByLabelText('Search drafting skills'), {
      target: { value: 'quitclaim' },
    });
    expect(mockTemplatesHook).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'quitclaim' }),
    );
  });

  it('shows controlling law and the verify checklist on the form step', () => {
    mockSelectedTemplate = {
      id: 't1',
      name: 'Notice to Explain',
      templateJson: {
        sections: [],
        outputFormat: 'letter',
        authorities: ['Labor Code, Art. 297'],
        verifyChecklist: ['Give at least five calendar days to answer'],
      },
    };
    render(<GeneratePleadingDialog {...defaultProps} />);
    fireEvent.click(screen.getByText('Motion to Dismiss'));
    expect(screen.getByText('Labor Code, Art. 297')).toBeInTheDocument();
    expect(screen.getByText('Give at least five calendar days to answer')).toBeInTheDocument();
  });
});
