export type CandidateRank = { utc: string; rms: number };

/** Keep the best mathematical fit and a meaningfully separate alternative. */
export function selectTwoCandidates(candidates: readonly CandidateRank[], separationMinutes = 20): CandidateRank[] {
  if (candidates.length <= 2) return [...candidates].sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc));
  const ranked = [...candidates].sort((a, b) => a.rms - b.rms || Date.parse(a.utc) - Date.parse(b.utc));
  const first = ranked[0];
  if (!first) return [];
  const second = ranked.slice(1).find(candidate => Math.abs(Date.parse(candidate.utc) - Date.parse(first.utc)) >= separationMinutes * 60000) ?? ranked[1];
  return second ? [first, second].sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc)) : [first];
}
