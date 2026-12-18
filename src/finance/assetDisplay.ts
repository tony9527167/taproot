/** Character limit for an asset note shown in a list row. */
export const assetRowNoteMaxCharacters = 80;

/** Trim a note for display; blank notes are hidden and long ones keep a trailing ellipsis dot. */
export function assetRowNote(note: string): string {
  const trimmed = note.trim();
  if (!trimmed) {
    return '';
  }

  const characters = Array.from(trimmed);
  if (characters.length <= assetRowNoteMaxCharacters) {
    return trimmed;
  }

  return `${characters.slice(0, assetRowNoteMaxCharacters - 1).join('')}.`;
}
