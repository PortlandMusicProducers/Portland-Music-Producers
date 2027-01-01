import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { portlandToday } from "../domain/schedule";
import type { DateString } from "../domain/types";

const TodayContext = createContext<DateString>("");

/**
 * Pages are built ahead of time, so the first render has to use the build date to match
 * the HTML. The real date takes over straight after, keeping schedules correct.
 */
export function TodayProvider({ buildDate, children }: { buildDate: DateString; children: ReactNode }) {
  const [today, setToday] = useState(buildDate);
  useEffect(() => {
    // While developing, add ?today=2027-05-12 to any address to see the site on that day.
    const preview = import.meta.env.DEV && /[?&]today=(\d{4}-\d{2}-\d{2})/.exec(window.location.search)?.[1];
    setToday(preview || portlandToday());
  }, []);
  return <TodayContext value={today}>{children}</TodayContext>;
}

export const useToday = () => use(TodayContext);
