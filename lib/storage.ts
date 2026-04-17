import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");

export async function readJsonFile<T>(
  name: string,
  fallback: T
): Promise<T> {
  try {
    const fullPath = join(DATA_DIR, name);
    const raw = await readFile(fullPath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJsonFile<T>(name: string, data: T): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const fullPath = join(DATA_DIR, name);
  await writeFile(fullPath, JSON.stringify(data, null, 2), "utf8");
}
