import { describe, expect, it } from 'vitest';
import { selectTwoCandidates } from './candidate-selection';
import { interpretCandidate } from './candidate-interpretation';
import type { DisplayChart } from './browser-astronomy';

describe('Two-candidate presentation', () => {
  it('does not present the same minute twice as different birth-time choices', () => {
    expect(selectTwoCandidates([
      { utc: '2000-01-01T06:05:00.000Z', rms: 1 },
      { utc: '2000-01-01T06:05:00.000Z', rms: 2 },
    ])).toEqual([{ utc: '2000-01-01T06:05:00.000Z', rms: 1 }]);
  });
  it('keeps the best fit and a separate alternative, ordered earlier then later', () => {
    const candidates = [
      { utc: '2000-01-01T06:05:00.000Z', rms: 0.1 },
      { utc: '2000-01-01T06:08:00.000Z', rms: 0.2 },
      { utc: '2000-01-01T06:40:00.000Z', rms: 0.3 },
      { utc: '2000-01-01T04:30:00.000Z', rms: 0.4 },
    ];
    expect(selectTwoCandidates(candidates).map(candidate => candidate.utc)).toEqual(['2000-01-01T06:05:00.000Z', '2000-01-01T06:40:00.000Z']);
    expect(selectTwoCandidates(candidates, 90).map(candidate => candidate.utc)).toEqual(['2000-01-01T04:30:00.000Z', '2000-01-01T06:05:00.000Z']);
  });
  it('derives the Ascendant ruler, house and actual major angular aspects', () => {
    const chart: DisplayChart = {
      utc: '2000-01-01T12:00:00.000Z', jd_ut: 2451545, jd_tt: 2451545.0007, delta_t_seconds: 64,
      ascendant: 0, descendant: 180, mc: 270, ic: 90, house_system: 'E', cusps: Array.from({ length: 12 }, (_, index) => index * 30),
      points: [
        { name: 'Sun', longitude: 3 }, { name: 'Moon', longitude: 92 }, { name: 'Mercury', longitude: 150 },
        { name: 'Venus', longitude: 200 }, { name: 'Mars', longitude: 61 }, { name: 'Jupiter', longitude: 250 },
        { name: 'Saturn', longitude: 280 }, { name: 'Uranus', longitude: 300 }, { name: 'Neptune', longitude: 320 }, { name: 'Pluto', longitude: 340 },
      ],
    };
    const interpretation = interpretCandidate(chart);
    expect(interpretation.sign).toBe('Aries');
    expect(interpretation.ruler).toMatchObject({ name: 'Mars', house: 3 });
    expect(interpretation.aspects.map(aspect => `${aspect.point}:${aspect.aspect}`)).toEqual(['Uranus:sextile', 'Mars:sextile', 'Moon:square', 'Sun:conjunct']);
  });
});
