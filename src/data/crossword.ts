import { buildPuzzle, type Puzzle } from '../../shared/crossword.mjs';

export const mini = buildPuzzle([
  '..HINT...',
  '..O......',
  '..T...GUM',
  'S.E.A.R..',
  'TELEGRAM.',
  'A...I.V..',
  'R...L.I..',
  '..ICE.T..',
  '......Y..',
], new Map([
  ['HINT', 'A little help with a tough clue'],
  ['HOTEL', 'A place to check in for the night'],
  ['GUM', 'Something to chew but rarely swallow'],
  ['GRAVITY', 'The force that keeps us grounded'],
  ['STAR', 'The Sun is one'],
  ['AGILE', 'Quick on your feet, or a way to develop software'],
  ['TELEGRAM', 'Message once sent by wire'],
  ['ICE', 'What a curling stone slides on'],
]));

export async function loadCrossword(): Promise<Puzzle> {
  try {
    const response = await fetch('/api/crossword', { signal: AbortSignal.timeout(10000) });
    if (response.ok) {
      const { puzzle } = await response.json();
      if (puzzle?.size === 15 && /^[A-Z.]{225}$/.test(puzzle.solution) &&
          Array.isArray(puzzle.entries) && puzzle.entries.length &&
          puzzle.entries.every((entry: Puzzle['entries'][number]) =>
            typeof entry?.clue === 'string' && Array.isArray(entry.cells) && entry.cells.length > 1 &&
            entry.cells.every(i => Number.isInteger(i) && i >= 0 && i < 225))) return puzzle;
    }
  } catch { /* The print edition includes a local mini puzzle. */ }
  return mini;
}
