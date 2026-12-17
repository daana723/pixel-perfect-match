import { Link } from '@tanstack/react-router';
import { ArrowRight, Clock3, Crosshair, GitCompareArrows, Moon, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeading } from './shared';
import { ResultImport, useResults } from './results-provider';
import { formatAngularGap, formatLocalEpoch, formatZodiac, localClock } from './astrology-display';
import { ChartWheel } from './chart-wheel';
import { planetGlyphs } from './astronomy-results';
import { interpretCandidate, aspectSummary } from './candidate-interpretation';
import { selectTwoCandidates, type CandidateRank } from './candidate-selection';
import type { BrowserCandidate } from './browser-astronomy';
import { ReportDownload } from './report-download';

export function CalculatedCandidates() {
  const { result, select } = useResults();
  const candidates = result ? selectTwoCandidates(result.candidates as CandidateRank[]) as BrowserCandidate[] : [];
  if (!result || !candidates.length) return <><PageHeading eyebrow="TWO-CANDIDATE INQUIRY" title="Your birth-time possibilities" description="Begin with a date, a place and a broad recollection. No exact birth time is required." /><div className="empty-view"><span className="empty-icon"><Crosshair size={26} /></span><h2>No candidates calculated yet</h2><p>Your two results will appear here with local times, Ascendant degrees and chart differences.</p><Button asChild><Link to="/new-rectification">Begin an inquiry <ArrowRight /></Link></Button></div><ResultImport /></>;
  const first = candidates[0];
  if (!first) return null;
  const second = candidates[1];
  const caseId = result.profile === 'browser-geocentric' ? result.case_id : result.input_record.id;
  return <>
    <PageHeading eyebrow="EXPERIMENTAL · TWO MATHEMATICAL FITS" title={second ? 'Two possibilities. One informed choice.' : 'One distinct sampled possibility.'} description="Compare the earlier and later candidates with family memories, records and your own astrological judgement." actions={<><ReportDownload /><Button asChild variant="outline"><Link to="/new-rectification" search={caseId ? { caseId } : {}}>Adjust inquiry</Link></Button></>} />
    <div className="calculation-notice"><ShieldCheck size={17} /><p><strong>Minute-level calculations, not minute-level certainty.</strong> These are experimental fits under your fixed pregnancy-duration assumption, not a verified classical Trutine result. A smaller angular difference is not evidence of the true birth time.</p></div>
    <div className="candidate-grid">{candidates.map((candidate, position) => {
      const index = result.candidates.findIndex(item => item.utc === candidate.utc && item.orientation === candidate.orientation);
      const interpretation = interpretCandidate(candidate.natal);
      const clock = localClock(candidate.utc, result.civil.timezone);
      return <article className="candidate-card" key={candidate.utc + candidate.orientation}>
        <div className="candidate-label"><span>CANDIDATE {position === 0 ? 'A' : 'B'}</span><span>{position === 0 ? 'Earlier possibility' : 'Later possibility'}</span></div>
        <time dateTime={candidate.utc}>{clock.time.slice(0, 5)}</time>
        <p className="candidate-date">{clock.date} · {result.civil.timezone}</p>
        <div className="candidate-ascendant"><span>ASCENDANT</span><strong>{formatZodiac(candidate.natal.ascendant)}</strong><span>MC {formatZodiac(candidate.natal.mc)}</span></div>
        <ChartWheel title={`Candidate ${position === 0 ? 'A' : 'B'} natal chart`} points={candidate.natal.points.map(point => ({ name: point.name, label: planetGlyphs[point.name] ?? point.name, longitude: point.longitude }))} ascendant={candidate.natal.ascendant} mc={candidate.natal.mc} cusps={candidate.natal.cusps} />
        <div className="candidate-interpretation"><h3>{interpretation.sign} rising</h3><p>{interpretation.risingPrompt}</p><dl><div><dt>Chart ruler</dt><dd>{interpretation.ruler.name} · {interpretation.ruler.position} · House {interpretation.ruler.house ?? '—'}</dd></div><div><dt>Angular emphasis</dt><dd>{aspectSummary(interpretation.aspects)}</dd></div></dl><small>Astrological interpretation prompt, not evidence for selecting a birth time.</small></div>
        <div className="candidate-epoch"><Moon size={15} /><div><strong>Assumed prenatal epoch</strong><span>{formatLocalEpoch(candidate.prenatal.utc, result.civil.timezone)}</span></div></div>
        <div className="candidate-fit"><span>{candidate.orientation}</span><span>Natal/prenatal gaps {formatAngularGap(candidate.r1)} · {formatAngularGap(candidate.r2)}</span></div>
        <Button asChild className="w-full"><Link to="/comparison" onClick={() => select(index)}>Explore this chart <ArrowRight /></Link></Button>
      </article>;
    })}</div>
    <section className="article-section what-changes"><div className="eyebrow"><GitCompareArrows size={14} /> WHAT CHANGES BETWEEN THEM</div><h2>Earlier or later is not a small difference</h2><p>The Ascendant, house frame and angular aspects can shift even when the planetary signs remain similar. Use this contrast to guide a family or documentary cross-check.</p><div className="astronomy-table-wrap"><table className="astronomy-table"><thead><tr><th>Comparison</th><th>Candidate A · earlier</th><th>Candidate B · later</th></tr></thead><tbody>
      <tr><th>Local clock time</th><td>{localClock(candidates[0]?.utc ?? '', result.civil.timezone).time.slice(0, 5)}</td><td>{localClock(candidates[1]?.utc ?? candidates[0]?.utc ?? '', result.civil.timezone).time.slice(0, 5)}</td></tr>
      <tr><th>Ascendant</th><td>{formatZodiac(candidates[0]?.natal.ascendant)}</td><td>{formatZodiac(candidates[1]?.natal.ascendant ?? candidates[0]?.natal.ascendant)}</td></tr>
      <tr><th>Midheaven</th><td>{formatZodiac(candidates[0]?.natal.mc)}</td><td>{formatZodiac(candidates[1]?.natal.mc ?? candidates[0]?.natal.mc)}</td></tr>
      <tr><th>Chart ruler</th><td>{interpretCandidate(first.natal).ruler.name}</td><td>{second ? interpretCandidate(second.natal).ruler.name : 'No distinct alternative'}</td></tr>
      <tr><th>Time separation</th><td colSpan={2}>{candidates[0] && candidates[1] ? `${Math.round((Date.parse(candidates[1].utc) - Date.parse(candidates[0].utc)) / 60000)} minutes` : 'Only one sampled candidate is available'}</td></tr>
    </tbody></table></div></section>
    <div className="result-next-step"><Clock3 size={20} /><div><strong>A useful next step</strong><p>Ask whether the earlier or later window fits the family story, then inspect the corresponding chart before treating either as a working birth time.</p></div><ReportDownload /></div>
    {result.search && <details className="result-details"><summary>How these two candidates were selected</summary><p>{result.search.completeness}</p><p>All four natal/prenatal horizon pairings remain separate in the calculation. Residual 1 compares prenatal Moon with the natal horizon; residual 2 compares natal Moon with the prenatal horizon. No confidence percentage is calculated.</p><p>Assumption: approximately {result.assumption.days / 7} weeks ({result.assumption.days} days). Positions: Astronomy Engine 2.1.19 or the explicitly identified imported offline engine.</p></details>}
  </>;
}
