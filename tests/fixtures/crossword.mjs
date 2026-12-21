export function randomCrossword() {
  const grid = Array.from({ length: 15 }, () => Array(15).fill(null));
  grid[0].splice(0, 3, 'M', 'A', 'P');
  grid[1][1] = 'R';
  grid[2][1] = 'T';
  return {
    status: 'ok',
    data: {
      size: 15, grid, theme: 'random', difficulty: 'medium',
      across: [{ number: 1, answer: 'MAP', clue: 'A guide to the roads', length: 3 }],
      down: [{ number: 2, answer: 'ART', clue: 'What a gallery displays', length: 3 }],
    },
  };
}
