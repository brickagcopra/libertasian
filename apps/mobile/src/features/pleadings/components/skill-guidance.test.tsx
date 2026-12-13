import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SkillGuidance } from './skill-guidance';

const templateJson = {
  sections: [],
  outputFormat: 'letter',
  authorities: ['Labor Code, Art. 297'],
  verifyChecklist: ['Give at least five calendar days to answer'],
};

describe('SkillGuidance', () => {
  it('is collapsed by default and expands on press', () => {
    render(<SkillGuidance templateJson={templateJson} />);
    expect(screen.queryByText('• Labor Code, Art. 297')).toBeNull();

    fireEvent.press(
      screen.getByLabelText('Controlling law and verify-before-filing checklist'),
    );

    expect(screen.getByText('• Labor Code, Art. 297')).toBeTruthy();
    expect(screen.getByText('Give at least five calendar days to answer')).toBeTruthy();
  });

  it('starts open when defaultOpen is set', () => {
    render(<SkillGuidance templateJson={templateJson} defaultOpen />);
    expect(screen.getByText('VERIFY BEFORE FILING OR SIGNING')).toBeTruthy();
  });

  it('renders nothing without authorities or a checklist', () => {
    const { toJSON } = render(
      <SkillGuidance templateJson={{ sections: [], outputFormat: 'letter' }} />,
    );
    expect(toJSON()).toBeNull();
  });
});
