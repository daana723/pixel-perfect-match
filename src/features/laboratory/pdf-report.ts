import { jsPDF } from 'jspdf';
import type { AstronomyResult } from './astronomy-results';
import type { BrowserResult, DisplayChart } from './browser-astronomy';
import { SUPPORT_URL } from './support';
import { formatAngularGap, formatZodiac, houseForLongitude, localClock } from './astrology-display';
import { aspectSummary, interpretCandidate } from './candidate-interpretation';
import { selectTwoCandidates, type CandidateRank } from './candidate-selection';

export type ReportResult = AstronomyResult | BrowserResult;
export function createReport(result: ReportResult, selected: number | null) {
  const pdf = new jsPDF();
  const candidates = selectTwoCandidates(result.candidates as CandidateRank[]) as (typeof result.candidates);
  const chosen = selected === null ? candidates[0] : result.candidates[selected];
  const baseNatal = chosen?.natal ?? result.natal, basePrenatal = chosen?.prenatal ?? result.prenatal;
  let y = 22;
  const safe = (text: string) => Array.from(text).map(character => { const code = character.codePointAt(0) ?? 0; return code > 255 ? `[U+${code.toString(16).toUpperCase()}]` : character; }).join('');
  const line = (text: string, size = 10, gap = 1) => {
    pdf.setFontSize(size);
    const rows = pdf.splitTextToSize(safe(text), 174) as string[];
    for (const row of rows) { if (y > 275) { pdf.addPage(); y = 22; } pdf.text(row, 18, y); y += size * .45 + 2; }
    y += gap;
  };
  const minute = (utc: string) => { const clock = localClock(utc, result.civil.timezone); return `${clock.date} ${clock.time.slice(0, 5)}`; };
  line('HERMES TRUTINE', 22); line('Two-Candidate Birth-Time Inquiry', 15); line('A timeless method. A precise inquiry.', 11); y += 4;
  line(`Case: ${result.case_name}`, 13);
  line(`Birth date and entered window: ${result.input_record.birthDate}, ${result.input_record.earliestTime} - ${result.input_record.latestTime} local (${result.civil.timezone}).`);
  line(`Birth place: ${result.input_record.city}, ${result.input_record.country}; ${result.input_record.latitude}, ${result.input_record.longitude}.`);
  line(`Explicit prenatal assumption: approximately ${result.assumption.days / 7} weeks (${result.assumption.days} days + ${result.assumption.hours} hours; ${result.assumption.convention}).`);
  line('EXPERIMENTAL DEMONSTRATION. These are mathematical Moon-horizon fits under a fixed-duration assumption, not a source-verified classical Trutine calculation or proof of the actual birth minute. No confidence percentage is implied.', 10, 5);
  function wheel(chart: DisplayChart, x: number, cy: number, title: string) {
    const radius = 31;
    pdf.setFontSize(10); pdf.text(title, x, cy - 38, { align: 'center' }); pdf.circle(x, cy, radius); pdf.circle(x, cy, radius - 7);
    const point = (longitude: number, r: number) => { const angle = (longitude - chart.ascendant) * Math.PI / 180; return [x - r * Math.cos(angle), cy + r * Math.sin(angle)] as const; };
    chart.cusps.forEach((longitude, index) => { const [px, py] = point(longitude, radius - 7); pdf.line(x, cy, px, py); const [tx, ty] = point(longitude + 15, 17); pdf.setFontSize(6); pdf.text(String(index + 1), tx, ty); });
    chart.points.forEach((pointValue, index) => { const [px, py] = point(pointValue.longitude, radius - 8 - index % 3 * 4); pdf.setFontSize(6); pdf.text(pointValue.name.slice(0, 2), px, py); });
  }
  function candidateSection(candidate: (typeof candidates)[number] | undefined, label: string) {
    if (!candidate) return;
    const interpretation = interpretCandidate(candidate.natal);
    line(`${label}: ${minute(candidate.utc)} (${result.civil.timezone})`, 15, 2);
    line(`Ascendant ${formatZodiac(candidate.natal.ascendant, false)}; MC ${formatZodiac(candidate.natal.mc, false)}; Moon ${formatZodiac(candidate.natal.points.find(point => point.name === 'Moon')?.longitude, false)}.`, 11);
    line(`${interpretation.sign} rising: ${interpretation.risingPrompt}`);
    line(`Chart ruler: ${interpretation.ruler.name} at ${interpretation.ruler.position}, house ${interpretation.ruler.house ?? 'unavailable'}.`);
    line(`Planet-Ascendant aspects: ${aspectSummary(interpretation.aspects)}`);
    line('Interpretation is an astrological prompt for comparison, not evidence for choosing a birth time.', 9);
    line(`Assumed prenatal epoch: ${minute(candidate.prenatal.utc)}. Pairing ${candidate.orientation}; prenatal Moon/natal horizon gap ${formatAngularGap(candidate.r1)}; natal Moon/prenatal horizon gap ${formatAngularGap(candidate.r2)}.`);
    if (y > 180) { pdf.addPage(); y = 25; } y += 45;
    wheel(candidate.natal, 62, y, `${label} natal`); wheel(candidate.prenatal, 148, y, `${label} prenatal`); y += 45;
    line('Planetary positions - Natal / Prenatal', 12);
    for (const point of candidate.natal.points) {
      const prenatalPoint = candidate.prenatal.points.find(item => item.name === point.name);
      line(`${point.name}: ${formatZodiac(point.longitude, false)} (house ${houseForLongitude(point.longitude, candidate.natal.cusps) ?? 'unavailable'}) / ${formatZodiac(prenatalPoint?.longitude, false)} (house ${prenatalPoint ? houseForLongitude(prenatalPoint.longitude, candidate.prenatal.cusps) ?? 'unavailable' : 'unavailable'})`, 9);
    }
    y += 5;
  }
  if (candidates.length) {
    candidateSection(candidates[0], 'CANDIDATE A - EARLIER');
    candidateSection(candidates[1], 'CANDIDATE B - LATER');
    if (candidates[0] && candidates[1]) line(`Time separation: ${Math.round((Date.parse(candidates[1].utc) - Date.parse(candidates[0].utc)) / 60000)} minutes. Compare the earlier and later possibilities with family memories and documentary records.`, 11);
  } else {
    line(`Selected time: ${minute(baseNatal.utc)} (${result.civil.timezone}). Not a rectified birth time.`, 13);
    line(`Ascendant ${formatZodiac(baseNatal.ascendant, false)}; MC ${formatZodiac(baseNatal.mc, false)}.`, 11);
    line(`Assumed prenatal epoch: ${minute(basePrenatal.utc)}.`);
    for (const point of baseNatal.points) line(`${point.name}: ${formatZodiac(point.longitude, false)} / ${formatZodiac(basePrenatal.points.find(item => item.name === point.name)?.longitude, false)}`);
  }
  line('Calculation record and limitations', 14);
  line(`${result.profile === 'browser-geocentric' ? 'Astronomy Engine 2.1.19 (MIT), browser geocentric' : 'Private offline Swiss Ephemeris import'}; tropical zodiac; ${baseNatal.house_system} houses. Browser positions are not represented as Swiss-equivalent precision. UTC is used as UT1 without DUT1 correction.`);
  if (result.search) line(result.search.completeness);
  line('Historical starting points: Pseudo-Ptolemy, Centiloquium, Aphorism 51; Abraham Ibn Ezra, Sefer ha-Moladot II 5; Sepharial, The Solar Epoch. Exact executable historical rules remain unresolved; no quotation or page-number claim is made.');
  line('Displayed minute resolution is not validated birth-time accuracy. Independent family, documentary and astrological cross-checking remains necessary.');
  if (result.input_record.notes) { line('Research notes', 13); line(result.input_record.notes); }
  if (SUPPORT_URL) line(`Optional one-time support: ${SUPPORT_URL}`);
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) { pdf.setPage(page); pdf.setFontSize(8); pdf.text(`Hermes Trutine | Experimental research | ${page} / ${pdf.getNumberOfPages()}`, 18, 289); }
  return pdf.output('blob');
}
