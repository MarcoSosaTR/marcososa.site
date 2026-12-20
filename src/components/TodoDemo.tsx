import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

type Todo = { id: number; title: string; completed: boolean };

const sample: Todo[] = [
  { id: 1, title: 'Separate server data from local edits', completed: true },
  { id: 2, title: 'Check the loading and error states', completed: false },
  { id: 3, title: 'Test a task that starts out checked', completed: false },
];

async function fetchTodos({ signal }: { signal: AbortSignal }): Promise<Todo[]> {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=6', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  });
  if (!response.ok) throw new Error('Could not load tasks');
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.every(item => Number.isInteger(item?.id) &&
    typeof item.title === 'string' && typeof item.completed === 'boolean')) throw new Error('Invalid tasks');
  return rows.slice(0, 6);
}

export default function TodoDemo() {
  const { t } = useTranslation();
  const { data, isError, isPending, isFetching, refetch } = useQuery({
    queryKey: ['demo', 'todos'], queryFn: fetchTodos, retry: false, staleTime: 60_000, refetchOnWindowFocus: false,
  });
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const tasks = data ?? (isError ? sample : []);
  const key = (task: Todo) => (data ? 'api-' : 'sample-') + task.id;
  const checked = (task: Todo) => overrides[key(task)] ?? task.completed;
  return <section className="todo-demo" aria-label={t("Interactive todo list")}>
    <div className="demo-heading"><h3>{t("Try the refactor")}</h3>
      <span aria-live="polite">{tasks.filter(checked).length} / {tasks.length} {t("done")}</span>
    </div>
    <p>{t("Toggle a task, then reload the list. Your changes stay in this demo until you reset them or close the article.")}</p>
    <div role="status">{isFetching ? t("Loading tasks…") : !data ? t("JSONPlaceholder is unavailable. Showing sample tasks.") :
      !tasks.length ? t("No tasks returned.") : isError ? t("Refresh failed. Showing cached tasks.") : t("Source · JSONPlaceholder")}</div>
    <ul>{tasks.map(task => <li key={key(task)}>
      <label><input type="checkbox" checked={checked(task)} onChange={event => {
        const value = event.currentTarget.checked;
        setOverrides(previous => ({ ...previous, [key(task)]: value }));
      }} /><span>{data ? task.title : t(task.title)}</span></label>
    </li>)}</ul>
    <div className="demo-actions">
      <button disabled={isPending || isFetching} onClick={() => void refetch()}>{isError ? t("Retry") : t("Reload list")}</button>
      <button disabled={!Object.keys(overrides).length} onClick={() => setOverrides({})}>{t("Reset changes")}</button>
    </div>
  </section>;
}
