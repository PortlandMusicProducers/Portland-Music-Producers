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
  useEffect(() => setToday(portlandToday()), []);
  return <TodayContext value={today}>{children}</TodayContext>;
}

export const useToday = () => use(TodayContext);
