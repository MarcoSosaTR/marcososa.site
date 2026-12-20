import { useMemo, useState } from 'react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import bash from 'highlight.js/lib/languages/bash';
import type { CodeExample } from '../types/article';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('bash', bash);

export default function CodeSamples({ examples }: { examples: CodeExample[] }) {
  const [index, setIndex] = useState(0);
  const current = examples[index] ?? examples[0];
  const { language, code } = current;
  const markup = useMemo(() => {
    const grammar = language === 'tsx' ? 'typescript' : language === 'jsx' ? 'javascript' : language;
    return hljs.getLanguage(grammar) ? hljs.highlight(code, { language: grammar }).value : null;
  }, [language, code]);
  return <div className="code-samples">
    <div className="sample-labels">
      {examples.map((item, i) => examples.length > 1
        ? <button key={i} aria-pressed={item === current} onClick={() => setIndex(i)}>{item.label}</button>
        : <strong key={i}>{item.label}</strong>)}
      <span>{language}</span>
    </div>
    <pre key={current.label} tabIndex={0} aria-label={current.label}>
      {/* Only the highlighter's escaped output is markup. Raw examples stay text. */}
      {markup === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: markup }} />}
    </pre>
  </div>;
}
