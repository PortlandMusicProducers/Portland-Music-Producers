// Reads our own source files to find every color, so the design system page can't go out of date.
import { readdir, readFile } from "node:fs/promises";
import { fullHex } from "./color";

export type Use = { file: string; line: number; where: string };
export type Token = { name: string; value: string };
export type Audit = {
  tokens: Token[];
  /** Where each token is used, by token name. */
  tokenUses: Record<string, Use[]>;
  /** Colors written directly into a file, other than the tokens themselves. */
  literals: (Use & { value: string })[];
  /** Every value given to these properties in our styles, with how often it appears. */
  type: Record<"font-size" | "font-weight" | "font-stretch" | "border width", { value: string; uses: Use[] }[]>;
  breakpoints: { value: string; uses: Use[] }[];
};

const literal = /#[0-9a-f]{3,8}\b|(?:rgb|hsl|oklch)a?\([^)]*\)/gi;
const lineAt = (text: string, index: number) => text.slice(0, index).split("\n").length;
const tidy = (value: string) => (value.startsWith("#") ? fullHex(value) : value);

export async function auditSource(): Promise<Audit> {
  const audit: Audit = {
    tokens: [], tokenUses: {}, literals: [],
    type: { "font-size": [], "font-weight": [], "font-stretch": [], "border width": [] }, breakpoints: [],
  };
  const count = (list: { value: string; uses: Use[] }[], value: string, use: Use) => {
    const known = list.find((item) => item.value === value);
    if (known) known.uses.push(use);
    else list.push({ value, uses: [use] });
  };
  const useToken = (name: string, use: Use) => (audit.tokenUses[name] ??= []).push(use);

  const names = (await readdir("app", { recursive: true })).filter((name) => /\.(css|tsx?)$/.test(name) && !/^dev\/|\.test\./.test(name));
  const files = [...names.sort().map((name) => `app/${name}`), "public/images/logo-tree.svg"];
  const texts = await Promise.all(files.map((file) => readFile(file, "utf8")));

  files.forEach((file, i) => {
    const raw = texts[i]!;
    if (file.endsWith(".css")) {
      // Blank out comments without moving anything to another line.
      const text = raw.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
      for (const media of text.matchAll(/max-width: ([\d.]+rem)\) \{/g)) {
        count(audit.breakpoints, media[1]!, { file, line: lineAt(text, media.index), where: "" });
      }
      for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = rule[1]!.trim().replace(/\s+/g, " ");
        const bodyStart = rule.index + rule[1]!.length + 1;
        for (const declaration of rule[2]!.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) {
          const [, property, value] = declaration as unknown as [string, string, string];
          const use = { file, line: lineAt(text, bodyStart + declaration.index), where: `${selector} (${property})` };
          if (selector === ":root" && property.startsWith("--")) {
            audit.tokens.push({ name: property, value });
            continue;
          }
          for (const [, name] of value.matchAll(/var\((--[\w-]+)/g)) useToken(name!, use);
          for (const [color] of value.matchAll(literal)) audit.literals.push({ ...use, value: tidy(color) });
          const size = { ...use, where: selector };
          if (selector === "@font-face") continue;
          if (property === "font-size" || property === "font-weight" || property === "font-stretch") count(audit.type[property], value, size);
          if (property === "font" && value !== "inherit") count(audit.type["font-size"], value.match(/[\d.]+rem/)?.[0] ?? value, size);
          if (/^border(-top|-bottom|-left|-right)?$/.test(property) && value !== "0") count(audit.type["border width"], value.split(" ")[0]!, size);
        }
      }
      return;
    }
    let id = "";
    raw.split("\n").forEach((source, index) => {
      id = source.match(/^\s*(?:\{ )?(?:id: )?"([\w.-]+)"[:,]/)?.[1] ?? id;
      const code = source.trim();
      const use = { file, line: index + 1, where: file.endsWith("categoryStyles.ts") || code.length > 60 ? id : code };
      const tokenNames = "ink|paper|yellow|red|blue|pink|mint";
      for (const [color] of source.matchAll(literal)) audit.literals.push({ ...use, value: tidy(color) });
      for (const pattern of [`palette\\.(${tokenNames})`, `className="page (${tokenNames})`, `[cC]olor: "?(${tokenNames})\\b`]) {
        for (const [, name] of source.matchAll(new RegExp(pattern, "g"))) useToken(`--${name}`, use);
      }
    });
  });
  return audit;
}
