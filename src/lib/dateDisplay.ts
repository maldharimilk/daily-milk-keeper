import { format } from "date-fns";

/** Parse YYYY-MM-DD without UTC day shift (common with `new Date("yyyy-MM-dd")`). */
export const parseLocalDate = (dateStr: string): Date =>
  new Date(dateStr.includes("T") ? dateStr : `${dateStr}T12:00:00`);

/** Indian-style display: 31/05/2026 */
export const formatDateDDMMYYYY = (dateStr: string): string =>
  format(parseLocalDate(dateStr), "dd/MM/yyyy");
