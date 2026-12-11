import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SearchFields } from './search-fields';
import type { SearchField } from './song-search';

const pressed = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true';

describe('SearchFields', () => {
  it('marks All when no field is picked, and the picked fields otherwise', () => {
    const onChange = vi.fn<(fields: SearchField[]) => void>();
    const { rerender } = render(<SearchFields value={[]} onChange={onChange} />);
    expect(pressed('All')).toBe(true);
    expect(pressed('Title')).toBe(false);

    rerender(<SearchFields value={['title', 'artist']} onChange={onChange} />);
    expect(pressed('All')).toBe(false);
    expect(pressed('Title')).toBe(true);
    expect(pressed('Artist')).toBe(true);
    expect(pressed('Lyrics')).toBe(false);
  });

  it('adds and removes a field, and goes back to All once every field is picked', async () => {
    const onChange = vi.fn<(fields: SearchField[]) => void>();
    const { rerender } = render(<SearchFields value={[]} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Title' }));
    expect(onChange).toHaveBeenLastCalledWith(['title']);

    rerender(<SearchFields value={['title', 'lyrics']} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Title' }));
    expect(onChange).toHaveBeenLastCalledWith(['lyrics']);
    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onChange).toHaveBeenLastCalledWith([]);

    rerender(<SearchFields value={['title', 'artist', 'lyrics']} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Code' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});
