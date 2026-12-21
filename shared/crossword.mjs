export const crosswordTheme = 'random';

// APIVerve provides a solution grid and numbered clues, without cell coordinates.
export function buildPuzzle(rows, clues) {
  const size = rows.length;
  if (size < 3 || size > 21 || !rows.every(row => row.length === size && /^[A-Z.]+$/.test(row))) {
    throw new Error('Invalid crossword grid');
  }
  const solution = rows.join('');
  const entries = [];
  const covered = new Set();
  let number = 0;
  for (let start = 0; start < solution.length; start++) {
    if (solution[start] === '.') continue;
    let numbered = false;
    for (const direction of ['across', 'down']) {
      const step = direction === 'across' ? 1 : size;
      const open = i => solution[i] && solution[i] !== '.' &&
        (step === size || Math.floor(i / size) === Math.floor(start / size));
      if (open(start - step) || !open(start + step)) continue;
      if (!numbered) number++;
      numbered = true;
      const cells = [];
      for (let i = start; open(i); i += step) {
        cells.push(i);
        covered.add(i);
      }
      const word = cells.map(i => solution[i]).join('');
      const clue = clues.get(word);
      if (typeof clue !== 'string' || !clue.trim() || clue.length > 500) throw new Error('Missing clue');
      entries.push({ number, direction, cells, clue: clue.trim() });
    }
    if (!covered.has(start)) throw new Error('Unclued square');
  }
  if (!entries.length || entries.length !== clues.size) throw new Error('Unmatched crossword clues');
  return { size, solution, entries };
}
