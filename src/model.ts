export interface Probe {
  role: 'button' | 'dialog' | 'heading' | 'table';
  name: string;
}
export interface Fixture {
  id: string;
  title: string;
  summary: string;
  html: string;
  probes: Probe[];
}
export interface DomFact {
  tag: string;
  id: string;
  text: string;
  role: string | null;
  ariaLabel: string | null;
  labelledBy: string | null;
  hiddenAncestor: boolean;
  visuallyRendered: boolean;
}
export interface ProbeResult extends Probe {
  matches: number;
}
export interface Report {
  fixture: string;
  browser: string;
  playwright: string;
  dom: DomFact[];
  snapshots: { standard: string; ai: string };
  probes: ProbeResult[];
}
export function summarizeMatches(matches: number): string {
  if (matches === 0) return 'No exact role match';
  if (matches === 1) return 'One exact role match';
  return 'Ambiguous locator';
}
