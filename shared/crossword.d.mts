export const crosswordTheme: string;
export type Entry = {
  number: number;
  direction: 'across' | 'down';
  cells: number[];
  clue: string;
};
export type Puzzle = { size: number; solution: string; entries: Entry[] };
export function buildPuzzle(rows: string[], clues: Map<string, string>): Puzzle;
