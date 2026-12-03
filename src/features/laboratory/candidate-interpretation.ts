import type { DisplayChart } from './browser-astronomy';
import { angularSeparation, formatZodiac, houseForLongitude, zodiacPosition } from './astrology-display';

const risingPrompts = [
  'A direct, initiating presentation: acting quickly, meeting life head-on, and making an immediate impression.',
  'A steady, deliberate presentation: moving at a measured pace, seeking continuity, and establishing trust through consistency.',
  'A curious, mobile presentation: asking questions, making connections, and adapting quickly to the surrounding environment.',
  'A receptive, protective presentation: reading the emotional atmosphere first and creating a sense of familiarity or shelter.',
  'A visible, expressive presentation: bringing warmth, personal presence, and a desire to live and create wholeheartedly.',
  'An observant, precise presentation: noticing details, organising what is needed, and offering practical competence.',
  'A relational, considerate presentation: reading both sides, seeking balance, and meeting others through dialogue and tact.',
  'An intense, private presentation: perceiving undercurrents, protecting vulnerability, and engaging with depth and resolve.',
  'An open, exploratory presentation: seeking meaning, room to move, and contact with unfamiliar ideas or places.',
  'A composed, purposeful presentation: taking responsibility, respecting structure, and building credibility over time.',
  'An independent, observant presentation: keeping some distance, questioning convention, and engaging through ideas or community.',
  'A sensitive, imaginative presentation: responding to subtle impressions and moving between empathy, symbolism, and intuition.',
] as const;
const rulers = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'] as const;
const aspects = [
  { angle: 0, orb: 8, name: 'conjunct', prompt: 'is brought directly into the outward presentation' },
  { angle: 60, orb: 4, name: 'sextile', prompt: 'offers a cooperative outlet for the outward presentation' },
  { angle: 90, orb: 6, name: 'square', prompt: 'introduces friction or a developmental demand around the outward presentation' },
  { angle: 120, orb: 6, name: 'trine', prompt: 'flows readily into the outward presentation' },
  { angle: 180, orb: 8, name: 'opposite', prompt: 'emphasises relationship and polarity in the outward presentation' },
] as const;

export function interpretCandidate(chart: DisplayChart) {
  const ascendant = zodiacPosition(chart.ascendant);
  const rulerName = rulers[ascendant.signIndex];
  if (!rulerName) throw new Error('Ascendant ruler is unavailable.');
  const ruler = chart.points.find(point => point.name === rulerName);
  if (!ruler) throw new Error('Ascendant ruler position is unavailable.');
  const rulerHouse = houseForLongitude(ruler.longitude, chart.cusps);
  const angularAspects = chart.points.flatMap(point => aspects.map(aspect => {
    const orb = Math.abs(angularSeparation(point.longitude, chart.ascendant) - aspect.angle);
    return { point: point.name, aspect: aspect.name, prompt: aspect.prompt, orb };
  }).filter(aspect => aspect.orb <= (aspects.find(item => item.name === aspect.aspect)?.orb ?? -1))).filter((aspect, index, all) => all.findIndex(other => other.point === aspect.point && other.aspect === aspect.aspect) === index).sort((a, b) => a.orb - b.orb).slice(0, 4);
  return {
    sign: ascendant.sign,
    risingPrompt: risingPrompts[ascendant.signIndex] ?? '',
    ruler: { name: rulerName, position: formatZodiac(ruler.longitude), house: rulerHouse },
    aspects: angularAspects,
  };
}

export function aspectSummary(aspects: ReturnType<typeof interpretCandidate>['aspects']) {
  if (!aspects.length) return 'No major planet–Ascendant aspect falls inside the demonstration orbs.';
  return aspects.map(aspect => `${aspect.point} ${aspect.aspect} ASC (orb ${aspect.orb.toFixed(1)}°): ${aspect.point} ${aspect.prompt}.`).join(' ');
}
