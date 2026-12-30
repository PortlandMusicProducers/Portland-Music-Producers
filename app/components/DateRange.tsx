import { formatDate } from "../domain/schedule";
import type { ScheduledEntry } from "../domain/types";

export function DateRange({ entry }: { entry: Pick<ScheduledEntry, "startDate" | "endDate"> }) {
  return (
    <>
      <time dateTime={entry.startDate}>{formatDate(entry.startDate)}</time>
      {entry.endDate !== entry.startDate && <> to <time dateTime={entry.endDate}>{formatDate(entry.endDate)}</time></>}
    </>
  );
}
