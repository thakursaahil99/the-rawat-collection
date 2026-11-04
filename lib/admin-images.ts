import { promises as fs } from "node:fs";
import path from "node:path";

import { UPLOAD_DIR } from "@/lib/db";

const IMAGE = /\.(png|jpe?g|webp)$/i;

async function list(dir: string, prefix: string) {
  try {
    return (await fs.readdir(dir)).filter((name) => IMAGE.test(name)).map((name) => `${prefix}/${name}`);
  } catch {
    return [];
  }
}

/** Every image the admin can pick: uploads first, then the bundled cut-outs. */
export async function listImages() {
  const [uploads, bundled] = await Promise.all([list(UPLOAD_DIR, "/media"), list(path.join(process.cwd(), "public", "products"), "/products")]);
  return [...uploads.reverse(), ...bundled.sort()];
}
