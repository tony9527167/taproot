import { describe, expect, it } from 'vitest';

import { assetRowNote, assetRowNoteMaxCharacters } from './assetDisplay';

describe('assetRowNote', () => {
  it('trims whitespace and hides blank notes', () => {
    expect(assetRowNote('  Savings  ')).toBe('Savings');
    expect(assetRowNote(' \n\t ')).toBe('');
  });

  it('keeps notes within the limit unchanged', () => {
    const note = 'a'.repeat(assetRowNoteMaxCharacters);
    expect(assetRowNote(note)).toBe(note);
  });

  it('shows a share description in full', () => {
    const note = 'some-company 12345 x 100 shares';

    expect(assetRowNote(note)).toBe(note);
  });

  it('truncates long notes with a trailing dot', () => {
    const note = 'a'.repeat(assetRowNoteMaxCharacters + 5);
    expect(assetRowNote(note)).toBe(`${'a'.repeat(assetRowNoteMaxCharacters - 1)}.`);
  });

  it('counts Unicode code points rather than UTF-16 units', () => {
    const note = '😀'.repeat(assetRowNoteMaxCharacters + 1);
    expect(Array.from(assetRowNote(note))).toHaveLength(assetRowNoteMaxCharacters);
  });
});
