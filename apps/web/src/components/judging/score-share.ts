type Criterion = { weight: number; maxScore: number };
// The API scores points times weight, divided by the maximum possible weighted points.
export function weightedPercent<T extends Criterion>(
  criteria: T[],
  points: (criterion: T) => number
) {
  let maximum = 0,
    earned = 0;
  for (const c of criteria) {
    const weight = c.weight ?? 1;
    maximum += c.maxScore * weight;
    earned += points(c) * weight;
  }
  return maximum > 0 ? Math.round((earned * 10000) / maximum) / 100 : 0;
}
export function share<T extends Criterion>(criteria: T[], item: T) {
  return weightedPercent(criteria, (c) => (c === item ? c.maxScore : 0));
}
