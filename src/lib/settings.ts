import { cache } from "react";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/constants";

export type SettingsMap = Record<string, string>;

const readSettings = cache(async (): Promise<SettingsMap> => {
  try {
    const rows = await db.storeSetting.findMany();
    const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    return { ...DEFAULT_SETTINGS, ...stored };
  } catch (error) {
    console.error("Could not load store settings", error);
    return { ...DEFAULT_SETTINGS };
  }
});

export async function getSettings(): Promise<SettingsMap> {
  return readSettings();
}

export async function getSetting(key: keyof typeof DEFAULT_SETTINGS | string): Promise<string> {
  const settings = await readSettings();
  return settings[key] ?? "";
}

export async function getNumericSetting(key: string): Promise<number> {
  const value = await getSetting(key);
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
