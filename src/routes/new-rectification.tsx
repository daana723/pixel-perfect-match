import { createFileRoute } from '@tanstack/react-router';
import { SimpleRectification } from '@/features/laboratory/simple-rectification';
import { metadata } from '@/features/laboratory/shared';
export const Route = createFileRoute('/new-rectification')({
  validateSearch: (search: Record<string, unknown>): { caseId?: string } => typeof search['caseId'] === 'string' ? { caseId: search['caseId'] } : {},
  head: () => metadata('New Rectification', 'Explore two private experimental birth-time candidates from a birth date, city, broad time recollection and explicit pregnancy-length assumption.'),
  component: Page,
});
function Page() { const { caseId } = Route.useSearch(); return caseId ? <SimpleRectification caseId={caseId} /> : <SimpleRectification />; }
