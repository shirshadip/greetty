export interface TemplateCategoryItem {
  slug: string;
  label: string;
}

export interface TemplateCategoryGroup {
  id: string;
  label: string;
  categories: readonly TemplateCategoryItem[];
}

export const TEMPLATE_CATEGORY_GROUPS: readonly TemplateCategoryGroup[] = [
  {
    id: "celebrations",
    label: "Celebrations",
    categories: [
      { slug: "birthday", label: "Birthday" },
      { slug: "anniversary", label: "Anniversary" },
      { slug: "graduation", label: "Graduation" },
      { slug: "congratulations", label: "Congratulations" },
      { slug: "baby-shower", label: "Baby shower" },
      { slug: "retirement", label: "Retirement" },
      { slug: "engagement", label: "Engagement" },
    ],
  },
  {
    id: "relationships",
    label: "Relationships",
    categories: [
      { slug: "valentines-day", label: "Valentine's Day" },
      { slug: "wedding", label: "Wedding" },
      { slug: "friendship", label: "Friendship" },
      { slug: "love-letters", label: "Love letters" },
      { slug: "family", label: "Family" },
      { slug: "mothers-day", label: "Mother's Day" },
      { slug: "fathers-day", label: "Father's Day" },
    ],
  },
  {
    id: "appreciation",
    label: "Appreciation",
    categories: [
      { slug: "thank-you", label: "Thank you" },
      { slug: "appreciation", label: "Appreciation" },
      { slug: "get-well-soon", label: "Get well soon" },
      { slug: "best-wishes", label: "Best wishes" },
      { slug: "farewell", label: "Farewell" },
      { slug: "sorry", label: "Sorry" },
    ],
  },
  {
    id: "festivals-holidays",
    label: "Festivals and Holidays",
    categories: [
      { slug: "new-year", label: "New Year" },
      { slug: "christmas", label: "Christmas" },
      { slug: "diwali", label: "Diwali" },
      { slug: "eid", label: "Eid" },
      { slug: "holi", label: "Holi" },
      { slug: "durga-puja", label: "Durga Puja" },
      { slug: "halloween", label: "Halloween" },
      { slug: "easter", label: "Easter" },
      { slug: "thanksgiving", label: "Thanksgiving" },
    ],
  },
  {
    id: "professional",
    label: "Professional",
    categories: [
      { slug: "business-greetings", label: "Business greetings" },
      { slug: "corporate-invitations", label: "Corporate invitations" },
      { slug: "event-invitations", label: "Event invitations" },
      { slug: "business-thank-you", label: "Thank-you notes" },
      { slug: "business-announcements", label: "Business announcements" },
    ],
  },
  {
    id: "special-occasions",
    label: "Special Occasions",
    categories: [
      { slug: "save-the-date", label: "Save the date" },
      { slug: "wedding-invitations", label: "Wedding invitations" },
      { slug: "party-invitations", label: "Party invitations" },
      { slug: "baby-announcements", label: "Baby announcements" },
      { slug: "event-announcements", label: "Event announcements" },
    ],
  },
] as const;

export const ALL_TEMPLATE_CATEGORIES: readonly TemplateCategoryItem[] =
  TEMPLATE_CATEGORY_GROUPS.flatMap((group) => group.categories);

export const CATEGORY_LABEL_BY_SLUG: Record<string, string> =
  Object.fromEntries(ALL_TEMPLATE_CATEGORIES.map((c) => [c.slug, c.label]));

export const VALID_CATEGORY_SLUGS = new Set(
  ALL_TEMPLATE_CATEGORIES.map((c) => c.slug),
);

export function getCategoryLabel(slug: string): string {
  return CATEGORY_LABEL_BY_SLUG[slug] ?? slug.replace(/-/g, " ");
}

export function getOrientationFromDimensions(
  widthMm: number,
  heightMm: number,
): "portrait" | "landscape" | "square" {
  if (widthMm === heightMm) return "square";
  return widthMm > heightMm ? "landscape" : "portrait";
}
