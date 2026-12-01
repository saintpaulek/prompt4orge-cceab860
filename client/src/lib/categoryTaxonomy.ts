export const CATEGORY_DISPLAY_LABELS: Record<string, string> = {
  SMM: "Social Media",
  "VA Tasks": "Virtual Assistant Tasks",
  "Automation Logic": "Automation & Workflows",
  SEO: "SEO & Blogging",
  "SEO & Content Optimization": "SEO & Blogging",
  "Content Strategy": "SEO & Blogging",
  "Blogging & Articles": "SEO & Blogging",
  "Email Marketing": "Email Marketing",
  "Email Marketing & Sequences": "Email Marketing",
  "Finance & Admin": "Finance & Admin",
  "Finance, Accounting & Admin": "Finance & Admin",
  "Personal Development": "Personal Productivity",
  "Personal Development & Productivity": "Personal Productivity",
  "WhatsApp / Messaging Business": "WhatsApp / Messaging Business",
  "Video & Shorts": "Video Generation",
  "Ecommerce & Product": "Ecommerce & Product",
};

export function displayCategoryName(value: string) {
  return CATEGORY_DISPLAY_LABELS[value] ?? value;
}

const mergedFilters: Array<{ id: string; label: string; values: string[] }> = [
  { id: "social-media", label: "Social Media", values: ["SMM"] },
  { id: "seo-content", label: "SEO & Blogging", values: ["SEO", "SEO & Content Optimization", "Content Strategy", "Blogging & Articles"] },
  { id: "email-marketing", label: "Email Marketing", values: ["Email Marketing", "Email Marketing & Sequences"] },
  { id: "finance-admin", label: "Finance & Admin", values: ["Finance & Admin", "Finance, Accounting & Admin"] },
  { id: "personal-growth", label: "Personal Productivity", values: ["Personal Development", "Personal Development & Productivity"] },
];

export type LibraryCategoryGroup = { id: string; label: string; values: string[] };
export function createLibraryCategoryGroups(categoryValues: readonly string[]): LibraryCategoryGroup[] {
  const available = new Set(categoryValues);
  const groupedValues = new Set<string>();
  const groups: LibraryCategoryGroup[] = [];
  for (const group of mergedFilters) {
    const values = group.values.filter(value => available.has(value));
    if (!values.length) continue;
    values.forEach(value => groupedValues.add(value));
    groups.push({ ...group, values });
  }
  for (const value of categoryValues) {
    if (groupedValues.has(value)) continue;
    groups.push({ id: `category:${value}`, label: displayCategoryName(value), values: [value] });
  }
  return groups;
}

export function normalizeLibraryCategoryFilter(value: string, groups: readonly LibraryCategoryGroup[]) {
  if (!value || value === "ALL") return "ALL";
  const group = groups.find(item => item.id === value || item.values.includes(value));
  return group?.id ?? "ALL";
}

export function getLibraryCategoryValues(value: string, groups: readonly LibraryCategoryGroup[]) {
  if (!value || value === "ALL") return [];
  return groups.find(item => item.id === value || item.values.includes(value))?.values ?? [];
}
