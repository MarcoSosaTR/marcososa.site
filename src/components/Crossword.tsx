import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { crosswordTheme, type Entry, type Puzzle } from '../../shared/crossword.mjs';
import { loadCrossword, mini } from '../data/crossword';
import './crossword.css';

export function Crossword() {
  const { t } = useTranslation();
  const panel = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return setNearby(true);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: '500px' });
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);
  const { data } = useQuery({
    queryKey: ['crossword', crosswordTheme, new Date().toISOString().slice(0, 10)],
    queryFn: loadCrossword, enabled: nearby, staleTime: Infinity, refetchOnWindowFocus: false,
  });
  const isMini = data?.size === mini.size;
  return <aside className="crossword" ref={panel} aria-label={t('Crossword')}>
    <div className="newspaper-kicker">{isMini ? t('Mixed topics') : t('Random theme')} · {isMini ? t('Mini') : t('Medium')}</div>
    <h3>{isMini ? t('The Mini Crossword') : t('The Daily Crossword')}</h3>
    {data ? <Board key={data.solution} puzzle={data} /> :
      <div className="crossword-loading" role="status">{t('Setting the grid…')}</div>}
  </aside>;
}

function readProgress(key: string, solution: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved?.solution === solution && Array.isArray(saved.letters) && saved.letters.length === solution.length &&
        saved.letters.every((letter: unknown) => typeof letter === 'string' && /^[A-Z]?$/.test(letter))) return saved.letters;
  } catch { /* Storage may be disabled. */ }
  return Array(solution.length).fill('');
}

function Board({ puzzle }: { puzzle: Puzzle }) {
  const { t } = useTranslation();
  const { solution, size, entries } = puzzle;
  const storageKey = 'dev-gazette.crossword.' + (size === mini.size ? 'mini' : 'daily');
  const [letters, setLetters] = useState<string[]>(() => readProgress(storageKey, solution));
  const [word, setWord] = useState(entries[0]);
  const [cell, setCell] = useState(entries[0].cells[0]);
  const [checking, setChecking] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const clueBar = useRef<HTMLDivElement>(null);
  const numbers = new Map(entries.map(entry => [entry.cells[0], entry.number]));
  const total = solution.replaceAll('.', '').length;
  const filled = letters.filter(Boolean).length;
  const wrong = (i: number) => !!letters[i] && letters[i] !== solution[i];
  const mistakes = letters.filter((_, i) => wrong(i)).length;
  const solved = filled === total && !mistakes;
  const label = (entry: Entry) => entry.number + ' ' + t(entry.direction === 'across' ? 'Across' : 'Down');

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({ solution, letters })); }
    catch { /* The puzzle still works in memory. */ }
  }, [storageKey, solution, letters]);

  function select(i: number, direction = word.direction, focus = true) {
    const options = entries.filter(entry => entry.cells.includes(i));
    if (!options.length) return;
    if (focus) inputs.current[i]?.focus({ preventScroll: true });
    setWord(options.find(entry => entry.direction === direction) || options[0]);
    setCell(i);
  }

  function choose(entry: Entry) {
    select(entry.cells.find(i => !letters[i]) ?? entry.cells[0], entry.direction);
    clueBar.current?.scrollIntoView({ block: 'nearest' });
  }

  function step(delta: number) {
    choose(entries[(entries.indexOf(word) + delta + entries.length) % entries.length]);
  }

  function write(i: number, letter: string) {
    const next = [...letters];
    next[i] = letter;
    setLetters(next);
    setChecking(false);
    const following = word.cells[word.cells.indexOf(i) + 1];
    if (letter && following !== undefined) select(following);
    else if (i !== cell) select(i);
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (/^[a-z]$/i.test(key)) write(cell, key.toUpperCase());
    else if (key === 'Backspace') write(letters[cell] ? cell : word.cells[word.cells.indexOf(cell) - 1] ?? cell, '');
    else if (key === 'Delete') write(cell, '');
    else if (key === ' ') select(cell, word.direction === 'across' ? 'down' : 'across');
    else if (key === 'Enter') step(event.shiftKey ? -1 : 1);
    else if (key.startsWith('Arrow')) {
      const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
      const delta = (horizontal ? 1 : size) * (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1);
      const target = cell + delta;
      if (!horizontal || Math.floor(cell / size) === Math.floor(target / size)) select(target, horizontal ? 'across' : 'down');
    } else return;
    event.preventDefault();
  }

  return <>
    <div className="crossword-clue" ref={clueBar}>
      <button aria-label={t('Previous clue')} onClick={() => step(-1)}>‹</button>
      <div aria-live="polite"><strong>{label(word)}</strong> <span lang="en">{word.clue}</span> ({word.cells.length})</div>
      <button aria-label={t('Next clue')} onClick={() => step(1)}>›</button>
    </div>
    <div className="crossword-grid" style={{ gridTemplateColumns: 'repeat(' + size + ', 1fr)' }}>
      {Array.from(solution, (letter, i) => letter === '.' ? <span key={i} /> :
        <label key={i} className={cell === i ? 'current' : word.cells.includes(i) ? 'highlight' : ''}>
          <span aria-hidden="true">{numbers.get(i)}</span>
          <input ref={node => { inputs.current[i] = node; }} tabIndex={cell === i ? 0 : -1}
            aria-label={t('Row {{row}}, column {{col}}', { row: Math.floor(i / size) + 1, col: i % size + 1 })}
            aria-invalid={checking && wrong(i)} value={letters[i]} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            onPointerDown={event => {
              if (cell === i && document.activeElement === event.currentTarget) {
                select(i, word.direction === 'across' ? 'down' : 'across');
              }
            }}
            onFocus={event => { select(i, word.direction, false); event.currentTarget.select(); }}
            onKeyDown={onKey}
            onChange={event => {
              const value = event.target.value.toUpperCase().replace(/[^A-Z]/g, '');
              write(i, value.slice(-1));
            }} />
        </label>)}
    </div>
    <div className="crossword-actions">
      <button onClick={() => setChecking(true)}>{t('Check')}</button>
      <button onClick={() => write(cell, solution[cell])}>{t('Reveal letter')}</button>
      <button onClick={() => {
        if (filled && window.confirm(t('Clear all your crossword letters?'))) {
          setLetters(Array(solution.length).fill(''));
          setChecking(false);
          select(entries[0].cells[0], entries[0].direction);
        }
      }}>{t('Clear')}</button>
      <span>{filled}/{total}</span>
    </div>
    <p className="crossword-status" role="status">{solved ? t('Solved! Every letter is correct.') :
      checking ? mistakes ? t('Incorrect letters: {{count}}', { count: mistakes }) :
        filled ? t('All correct so far!') : t('Enter a letter to check it.') :
      t('Tap a crossing twice or press Space to switch direction.')}</p>
    <details className="crossword-list">
      <summary>{t('All clues')} ({entries.length})</summary>
      <div>{(['across', 'down'] as const).map(direction => <div key={direction}>
        <h4>{t(direction === 'across' ? 'Across' : 'Down')}</h4>
        {entries.filter(entry => entry.direction === direction).map(entry =>
          <button key={entry.number} aria-pressed={word === entry} onClick={() => choose(entry)}>
            <strong>{entry.number}</strong> <span lang="en">{entry.clue} ({entry.cells.length})</span>
          </button>)}
      </div>)}</div>
    </details>
  </>;
}
