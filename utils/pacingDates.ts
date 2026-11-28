import { parseISO } from 'date-fns';

// Date inputs and date-only CSV values represent local calendar days.
// Keep existing timestamp parsing, including any offset supplied in the CSV.
export function parsePacingDate(value: string): Date {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseISO(value) : new Date(value);
}
