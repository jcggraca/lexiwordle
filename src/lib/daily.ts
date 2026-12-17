import { dayNumber } from "../game/logic";
import { dailyStore, type DailyWords } from "../server/daily";

export async function getDailyWords(day: number): Promise<DailyWords> {
  "use server";
  if (!Number.isInteger(day) || Math.abs(day - dayNumber()) > 1) {
    throw new Error(`Invalid day: ${day}`);
  }
  return dailyStore().get(day);
}
