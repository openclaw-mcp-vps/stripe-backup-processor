import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIRECTORY = path.join(process.cwd(), "data");

async function ensureDataDirectory() {
  await mkdir(DATA_DIRECTORY, { recursive: true });
}

function resolveTarget(filename: string) {
  return path.join(DATA_DIRECTORY, filename);
}

export async function readJsonFile<T>(filename: string, fallback: T): Promise<T> {
  await ensureDataDirectory();

  const target = resolveTarget(filename);

  try {
    const raw = await readFile(target, "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    const maybeFsError = error as NodeJS.ErrnoException;

    if (maybeFsError.code === "ENOENT") {
      await writeJsonFile(filename, fallback);
      return fallback;
    }

    if (error instanceof SyntaxError) {
      return fallback;
    }

    throw error;
  }
}

export async function writeJsonFile<T>(filename: string, data: T): Promise<void> {
  await ensureDataDirectory();
  const target = resolveTarget(filename);
  await writeFile(target, JSON.stringify(data, null, 2), "utf8");
}
