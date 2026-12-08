import { describe, expect, it } from 'vitest';
import { render, screen } from '../../../tests/helpers/render';
import UserMenuFooter from './UserMenuFooter';

describe('UserMenuFooter', () => {
  it.each([
    { dark: false, logo: '/text-dark.svg' },
    { dark: true, logo: '/text-light.svg' },
  ])('shows the running version and the $logo mark without promotional links', ({ dark, logo }) => {
    render(<UserMenuFooter appVersion="5.2.2" dark={dark} />);
    expect(screen.getByText('v5.2.2')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'TREK' })).toHaveAttribute('src', logo);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
