import { useSyncExternalStore } from "react";
import { easternDay } from "./events";

const never = () => () => {};

/**
 * Today, as YYYY-MM-DD. Pages are kept for up to a day, so the first render uses the day the page was made (`madeOn`, from
 * the server) to match its HTML, and the real day takes over right after.
 */
export const useToday = (madeOn: string) =>
  useSyncExternalStore(never, () => easternDay(new Date()), () => madeOn);
