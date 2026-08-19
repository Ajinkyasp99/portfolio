/**
 * profile.js — Facts that change with the calendar, in one place.
 *
 * Years of experience is derived from the joining date rather than hardcoded,
 * so the site stays correct without edits: it reads "4+" through Jan 2027 and
 * flips to "5+" in Feb 2027 on its own.
 */

/** First day at CarbonMinus (then Enerlly) — the start of professional experience. */
export const CAREER_START = '2022-02-01';

/** Whole years elapsed since CAREER_START, floored (so "4+" means 4 years and change). */
export function yearsOfExperience(from = new Date()) {
  const start = new Date(CAREER_START);
  let years = from.getFullYear() - start.getFullYear();
  // Not yet past this year's anniversary? Then a full year hasn't elapsed.
  const beforeAnniversary =
    from.getMonth() < start.getMonth() ||
    (from.getMonth() === start.getMonth() && from.getDate() < start.getDate());
  if (beforeAnniversary) years -= 1;
  return Math.max(0, years);
}

/** Display form, e.g. "4+". */
export function yearsLabel(from = new Date()) {
  return `${yearsOfExperience(from)}+`;
}
