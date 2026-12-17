import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowRight, Clock3, LockKeyhole, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCases } from './case-provider';
import { useResults } from './results-provider';
import { caseInputSchema, type CaseInput } from './cases';
import { CityPicker } from './city-picker';
import { birthCityFields } from './cities';
import { PageHeading } from './shared';

const dayParts = {
  dawn: { label: 'Early morning · 03:00–06:00', earliest: '03:00', latest: '06:00' },
  morning: { label: 'Morning · 06:00–12:00', earliest: '06:00', latest: '12:00' },
  afternoon: { label: 'Afternoon · 12:00–18:00', earliest: '12:00', latest: '18:00' },
  evening: { label: 'Evening · 18:00–23:00', earliest: '18:00', latest: '23:00' },
  night: { label: 'Night · 23:00–03:00', earliest: '23:00', latest: '03:00' },
  anytime: { label: 'Any time that day · 00:00–23:59', earliest: '00:00', latest: '23:59' },
} as const;
type DayPart = keyof typeof dayParts;
type Fields = { name: string; birthDate: string; earliestTime: string; latestTime: string; city: string; country: string; latitude: string; longitude: string; timezone: string; houseSystem: 'E' | 'W' };
const empty: Fields = { name: '', birthDate: '', earliestTime: '', latestTime: '', city: '', country: '', latitude: '', longitude: '', timezone: '', houseSystem: 'E' };
function Field({ label, hint, children, wide = false }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <label className={`field ${wide ? 'field-wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function SimpleRectification({ caseId }: { caseId?: string }) {
  const { cases, ready, error: storageError, save } = useCases();
  const { setBrowserResult } = useResults();
  const navigate = useNavigate();
  const existing = cases.find(record => record.id === caseId);
  const [fields, setFields] = useState<Fields>(empty);
  const [mode, setMode] = useState<'part' | 'range'>('part');
  const [part, setPart] = useState<DayPart>('evening');
  const [weeks, setWeeks] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!existing) return;
    setFields({ name: existing.name, birthDate: existing.birthDate, earliestTime: existing.earliestTime, latestTime: existing.latestTime, city: existing.city, country: existing.country, latitude: String(existing.latitude), longitude: String(existing.longitude), timezone: existing.timezone, houseSystem: existing.houseSystem === 'W' ? 'W' : 'E' });
    setWeeks(String(existing.assumptions[0]?.days ? existing.assumptions[0].days / 7 : ''));
    setMode('range');
  }, [existing]);
  function update<K extends keyof Fields>(key: K, value: Fields[K]) { setFields(previous => ({ ...previous, [key]: value })); }
  function input(key: keyof Fields, type = 'text', placeholder = '') {
    return <Input type={type} value={fields[key]} onChange={event => update(key, event.target.value as Fields[typeof key])} placeholder={placeholder} />;
  }
  function data(): CaseInput {
    const window = mode === 'part' ? dayParts[part] : { earliest: fields.earliestTime, latest: fields.latestTime };
    const number = (value: string) => value.trim() ? Number(value) : NaN;
    return {
      name: fields.name.trim() || `Birth-time inquiry · ${fields.city || 'untitled'}`,
      birthDate: fields.birthDate, earliestTime: window.earliest, latestTime: window.latest,
      city: fields.city, country: fields.country, latitude: number(fields.latitude), longitude: number(fields.longitude), altitude: 0,
      timezone: fields.timezone, ambiguity: existing?.ambiguity ?? 'reject', uncertainty: existing?.uncertainty ?? '',
      assumptions: [{ days: Number(weeks) * 7, hours: 0, convention: 'custom', approximate: true }],
      sameLocation: true, prenatalCity: fields.city, prenatalLatitude: number(fields.latitude), prenatalLongitude: number(fields.longitude), prenatalAltitude: 0,
      conceptionDate: '', method: 'modern', houseSystem: fields.houseSystem, notes: existing?.notes ?? '', verification: existing?.verification ?? 'unverified',
    };
  }
  async function calculate() {
    setErrors([]); setBusy(true); setProgress(0);
    try {
      const parsed = caseInputSchema.safeParse(data());
      if (!parsed.success) {
        const messages = parsed.error.issues.map(issue => {
          const key = String(issue.path[0]);
          if (key === 'assumptions') return 'Pregnancy length: enter an approximate number of weeks.';
          if (key === 'earliestTime' || key === 'latestTime') return 'Time window: enter both times, for example 3:00 AM and 9:00 AM.';
          if (key === 'timezone') return 'Birth city: choose a city from the list, or enter a valid timezone in Location details.';
          if (key === 'latitude' || key === 'longitude') return 'Birth city: choose a city from the list, or enter coordinates in Location details.';
          if (key === 'birthDate') return 'Birth date: enter a valid date.';
          if (key === 'city' || key === 'country') return 'Birth place: enter the city and country.';
          return issue.message;
        });
        setErrors([...new Set(messages)].slice(0, 4));
        return;
      }
      const { calculateBrowser } = await import('./browser-astronomy');
      const result = await calculateBrowser(parsed.data, parsed.data.earliestTime, 0, true, setProgress);
      if (!result.candidates.length) throw new Error('No sampled alignment was found in this window. Try a wider window or a different pregnancy estimate.');
      const savedId = await save(parsed.data, caseId);
      setBrowserResult({ ...result, case_id: savedId });
      await navigate({ to: '/candidates' });
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'The calculation could not be completed.']);
    } finally { setBusy(false); }
  }
  if (caseId && ready && !existing) return <><PageHeading eyebrow="BIRTH-TIME INQUIRY" title="Case not found" description="This case may have been deleted or stored on another device." /><Button asChild variant="outline"><Link to="/cases">Return to my cases</Link></Button></>;
  return <>
    <PageHeading eyebrow="PRIVATE BIRTH-TIME INQUIRY" title={caseId ? 'Refine your inquiry' : 'Find two birth-time possibilities'} description="A date, a place, and a broad recollection are enough to begin. You do not need an exact birth time." />
    <div className="calculation-notice"><LockKeyhole size={17} /><p><strong>Private experimental demonstration.</strong> Two mathematical Moon–horizon fits will be offered for comparison. This is not a source-verified classical Trutine or proof of the actual birth minute.</p></div>
    <div className="simple-form">
      <section className="simple-form-section"><div className="simple-section-number">01</div><div className="simple-section-content"><h2>When were you born?</h2><p>Use the local calendar date at the place of birth.</p><div className="field-grid">
        <Field label="Case name (optional)">{input('name', 'text', 'A private name for this inquiry')}</Field>
        <Field label="Birth date">{input('birthDate', 'date')}</Field>
      </div></div></section>
      <section className="simple-form-section"><div className="simple-section-number">02</div><div className="simple-section-content"><h2>What do you remember?</h2><p>Choose either option. A broad family recollection is welcome.</p>
        <div className="time-mode-options"><Button type="button" variant="outline" aria-pressed={mode === 'part'} data-active={mode === 'part'} onClick={() => setMode('part')}><Clock3 /><strong>A part of the day</strong><span>“Sometime in the evening”</span></Button><Button type="button" variant="outline" aria-pressed={mode === 'range'} data-active={mode === 'range'} onClick={() => setMode('range')}><SlidersHorizontal /><strong>A custom time window</strong><span>“Between 3 and 9 AM”</span></Button></div>
        {mode === 'part' ? <Field label="Part of the day" wide><select value={part} onChange={event => setPart(event.target.value as DayPart)}>{Object.entries(dayParts).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></Field> : <div className="field-grid"><Field label="Earliest possible time" hint="Flexible formats: 3:00 AM, 03.00, 0300">{input('earliestTime', 'text', 'e.g. 3:00 AM')}</Field><Field label="Latest possible time" hint="If earlier than the start, it means after midnight">{input('latestTime', 'text', 'e.g. 9:00 AM')}</Field></div>}
      </div></section>
      <section className="simple-form-section"><div className="simple-section-number">03</div><div className="simple-section-content"><h2>Where were you born?</h2><p>Choose a city to fill its coordinates and historical timezone automatically.</p><CityPicker label="Birth city" value={fields.city} onChange={city => setFields(previous => ({ ...previous, city, country: '', latitude: '', longitude: '', timezone: '' }))} onSelect={city => setFields(previous => ({ ...previous, ...birthCityFields(city) }))} />
        {fields.latitude && fields.longitude && fields.timezone && <div className="location-confirmation"><MapPin size={16} /><span>{fields.city}, {fields.country} · {fields.latitude}, {fields.longitude} · {fields.timezone}</span></div>}
        <details className="location-details"><summary>Manual location details</summary><div className="field-grid"><Field label="Country">{input('country', 'text', 'Country')}</Field><Field label="Historical IANA timezone" hint="For example Europe/Bucharest">{input('timezone', 'text', 'Europe/London')}</Field><Field label="Latitude">{input('latitude', 'number', 'e.g. 51.5074')}</Field><Field label="Longitude">{input('longitude', 'number', 'e.g. -0.1278')}</Field></div></details>
      </div></section>
      <section className="simple-form-section"><div className="simple-section-number">04</div><div className="simple-section-content"><h2>One explicit assumption</h2><p>An estimate is enough. This interval is used experimentally; it is not presented as a confirmed conception epoch.</p><div className="field-grid"><Field label="Approximate pregnancy length" hint="A best estimate is fine; no universal duration is assumed"><Input type="number" min="1" max="71" step="0.5" value={weeks} onChange={event => setWeeks(event.target.value)} placeholder="Weeks, e.g. 38" /></Field><Field label="House system"><select value={fields.houseSystem} onChange={event => update('houseSystem', event.target.value as 'E' | 'W')}><option value="E">Equal houses</option><option value="W">Whole sign houses</option></select></Field></div></div></section>
      {(errors.length > 0 || storageError) && <div className="error-banner" role="alert">{storageError}{errors.map(error => <p key={error}>{error}</p>)}</div>}
      <div className="simple-submit"><div><LockKeyhole size={15} /><span>Calculated and saved only on this device.</span></div><Button size="lg" disabled={busy || !ready || Boolean(storageError)} onClick={() => void calculate()}><Search />{busy ? `Searching… ${progress}%` : 'Find my two candidates'}{!busy && <ArrowRight />}</Button></div>
    </div>
  </>;
}
