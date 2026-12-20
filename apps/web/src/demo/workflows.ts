import { criteria, Data, Evaluation, EventData, Project, score, weights } from './model';

export function reviews(p: Project): Evaluation[] {
  return p.panel ?? [{ judge: p.judge, points: p.points, feedback: p.feedback }];
}
export function evaluation(p: Project, judge: string) {
  return reviews(p).find((row) => row.judge === judge);
}
export function summarize(panel: Evaluation[]): Partial<Project> {
  const complete = panel.length > 0 && panel.every((row) => row.points.length === criteria.length);
  return {
    panel,
    judge: panel[0].judge,
    points: complete
      ? criteria.map((_, i) => panel.reduce((sum, row) => sum + row.points[i], 0) / panel.length)
      : [],
    feedback: complete ? panel.map((row) => row.feedback).join('\n') : '',
  };
}
export function standings(e: EventData) {
  return e.projects
    .filter((p) => p.points.length && p.review === 'Cleared')
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        b.points[0] - a.points[0] ||
        b.points[1] - a.points[1] ||
        a.title.localeCompare(b.title)
    );
}
export function rating(row: Evaluation) {
  return row.points.reduce((n, v, i) => n + v * weights[i], 0) / 10;
}
export function due(data: Data, now: number) {
  if (!data.events.some((e) => e.pendingNews?.some((a) => a.at <= now))) return data;
  const copy = structuredClone(data);
  for (const e of copy.events) {
    for (const a of (e.pendingNews || []).filter((x) => x.at <= now).sort((a, b) => a.at - b.at)) {
      e.news.unshift(a.text);
      e.log.unshift('Scheduled announcement published · ' + new Date(a.at).toLocaleString());
    }
    e.pendingNews = e.pendingNews?.filter((a) => a.at > now);
  }
  return copy;
}
export function certificateId(event: number, rank: number) {
  return 'AH-' + (event + 1) + '-' + (rank + 101);
}
export function lookup(data: Data, id: string) {
  const [prefix, event, code] = id.trim().toUpperCase().split('-');
  const e = data.events[+event - 1],
    index = +code - 101;
  if (
    prefix !== 'AH' ||
    !e ||
    e.phase !== 'Published' ||
    certificateId(+event - 1, index) !== id.trim().toUpperCase()
  )
    return;
  const p = standings(e)[index];
  if (p) return { p, e, rank: index + 1 };
}
function fragments(source: string) {
  const tokens = source.toLowerCase().match(/[a-z0-9_]+|[^\s\w]/g) || [];
  return new Set(tokens.slice(4).map((_, i) => tokens.slice(i, i + 5).join(' ')));
}
export function inspect(e: EventData, p: Project) {
  const files = fragments(p.source || '');
  let best = 0,
    match = '';
  for (const other of e.projects) {
    if (p.team === other.team) continue;
    if (p.repo.toLowerCase() === other.repo.toLowerCase())
      return { review: 'Flagged', evidence: 'Same repository as ' + other.title };
    if (!other.source || files.size < 10) continue;
    const peer = fragments(other.source);
    const shared = [...files].filter((x) => peer.has(x)).length;
    const overlap = shared / (files.size + peer.size - shared);
    if (overlap > best) {
      best = overlap;
      match = other.title;
    }
  }
  const evidence =
    files.size < 10
      ? 'Repository checked. Too little source text for comparison.'
      : !e.projects.some((o) => o.team !== p.team && o.source && fragments(o.source).size >= 10)
        ? 'Repository checked. No other comparable code samples.'
        : 'Highest sample overlap: ' +
          Math.round(best * 100) +
          '%' +
          (match ? ' with ' + match : '') +
          '. Review shared libraries manually.';
  return { review: best >= 0.6 ? 'Flagged' : 'Pending', evidence };
}
export function exportRows(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const s = String(value);
          return '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
        })
        .join(',')
    )
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
