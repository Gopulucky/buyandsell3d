/**
 * The facts a buyer reads before paying. A row exists only when the listing has
 * the fact: nothing here is a default or a guess.
 */
export interface DetailRow { label: string; value: string }

interface Version {
  is_latest?: boolean;
  file_format?: string | null;
  file_size?: number | null;
  printability_report?: {
    status?: string;
    issues?: string[] | null;
    volume_mm3?: number | null;
    dimensions?: { x?: number; y?: number; z?: number } | null;
  } | null;
}

export type PrintSettings = {
  recommended_materials?: string[];
  layer_height?: number | string;
  supports_required?: boolean;
  supports?: string;
  infill_percentage?: number;
  infill?: string;
  raft_brim_required?: boolean;
} | null | undefined;

const CHECKS: Record<string, string> = { pass: "Passed", warning: "Passed with warnings" };

function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function rows(entries: [string, string | undefined | null | false][]): DetailRow[] {
  return entries.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

function latest(product: { versions?: Version[] | null }): Version | undefined {
  const versions = product.versions ?? [];
  return versions.find((item) => item.is_latest) ?? versions[versions.length - 1];
}

function sizeText(version?: Version): string | undefined {
  const size = version?.printability_report?.dimensions;
  const axes = size ? [size.x, size.y, size.z] : [];
  return axes.length === 3 && axes.every((n) => typeof n === "number") ? `${axes.map((n) => Math.round(n as number)).join(" × ")} mm` : undefined;
}

export function includedRows(
  product: { versions?: Version[] | null; license_type?: string | null },
  formats: readonly string[],
): DetailRow[] {
  const version = latest(product);
  const report = version?.printability_report;
  const digital = formats.includes("digital");
  const physical = formats.includes("physical");
  const bytes = version?.file_size ? fileSize(version.file_size) : "";
  // A download is exactly one file: say so, so there is no surprise after paying.
  const file = !version?.file_format ? undefined
    : digital ? `1 × ${version.file_format} file${bytes ? ` (${bytes})` : ""}`
    : [version.file_format, bytes].filter(Boolean).join(", ");
  return rows([
    [digital ? "You download" : "File", file],
    ["Size", sizeText(version)],
    ["Volume", report?.volume_mm3 != null && `${(report.volume_mm3 / 1000).toFixed(1)} cm³`],
    ["Printability check", report?.status && CHECKS[report.status]],
    ["Licence", product.license_type],
    ["Delivery", digital && physical ? "Download after payment, or printed and shipped" : digital ? "Download after payment" : physical && "Printed and shipped"],
  ]);
}

/**
 * The one quiet line beside the price: what you get, the licence and the check.
 * `format` is null while two formats are on offer, since the picker then says what you get.
 */
export function purchaseSummary(
  product: { versions?: Version[] | null; license_type?: string | null },
  format: "digital" | "physical" | null,
): { key: "delivery" | "licence" | "printability"; label: string }[] {
  const version = latest(product);
  const check = version?.printability_report?.status;
  const bytes = version?.file_size ? ` (${fileSize(version.file_size)})` : "";
  const entries: ["delivery" | "licence" | "printability", string | undefined][] = [
    ["delivery", format === "digital" ? `Instant ${version?.file_format || "digital"} download${bytes}`
      : format === "physical" ? "Finished print, shipping added at checkout" : undefined],
    ["licence", product.license_type ? `${product.license_type} licence` : undefined],
    ["printability", check && CHECKS[check] ? `Printability ${CHECKS[check].toLowerCase()}` : undefined],
  ];
  return entries.flatMap(([key, label]) => (label ? [{ key, label }] : []));
}

/** What a passed check means, matching backend/app/services/printability.py. */
export function printabilityNote(product: { versions?: Version[] | null }): { summary: string; issues: string[] } | null {
  const report = latest(product)?.printability_report;
  if (!report?.status || !CHECKS[report.status]) return null;
  return {
    summary: "An automatic check of the uploaded file: the mesh closes into a watertight solid (small holes are patched for the check, not in your download), "
      + "no more than a quarter of its faces are steep overhangs, and it is not suspiciously thin for its size. It is not a test print.",
    issues: report.status === "warning" ? report.issues ?? [] : [],
  };
}

/** Plain words for the licences covered by the Terms of Service ("personal use only, no reselling"). */
export function licenceSummary(license?: string | null): { allowed: string; notAllowed: string } | null {
  if (!/^(personal use|standard)$/i.test(license?.trim() ?? "")) return null;
  return {
    allowed: "Printing it for your own use.",
    notAllowed: "Reselling or sharing the file, or selling prints of it.",
  };
}

export function printRows(settings: PrintSettings): DetailRow[] {
  if (!settings) return [];
  const { layer_height: height, supports_required: needed, supports, infill_percentage: infill } = settings;
  const supportText = typeof needed === "boolean"
    ? (needed ? "Required" : "Not required")
    : supports && (supports === "none" ? "Not required" : supports[0].toUpperCase() + supports.slice(1));
  return rows([
    ["Material", settings.recommended_materials?.join(", ")],
    ["Layer height", typeof height === "number" ? height > 0 && `${height} mm` : height?.replace(/\s*mm$/, " mm")],
    ["Supports", supportText],
    ["Infill", typeof infill === "number" ? infill > 0 && `${infill}%` : settings.infill],
    ["Raft or brim", typeof settings.raft_brim_required === "boolean" && (settings.raft_brim_required ? "Needed" : "Not needed")],
  ]);
}
