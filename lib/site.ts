import fs from "node:fs";
import path from "node:path";

export type Site = {
  name: string;
  eyebrow: string;
  headline: string[];
  lede: string;
  email: string;
  scope: string;
  skills: { group: string; items: string[] }[];
};

export const SITE_FILE = path.join(process.cwd(), "content", "site.json");
export const getSite = (): Site => JSON.parse(fs.readFileSync(SITE_FILE, "utf8"));
