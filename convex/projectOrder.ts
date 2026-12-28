// The three orders a project can hold. Lower numbers come first; a project
// without a number goes last, in the order it had before that number existed.
//   homeOrder: the homepage, featured projects only
//   allOrder:  the "All work" tab on /projects
//   order:     its own tab on /projects, "App projects" or "Website projects"
// Shared by the Convex functions, the public pages and the admin.
type Orderable = {
  category: "app" | "website";
  order?: number;
  allOrder?: number;
  homeOrder?: number;
};

const LAST = 999;

export const byCategoryOrder = (a: Orderable, b: Orderable) =>
  (a.order ?? LAST) - (b.order ?? LAST);

export const byHomeOrder = (a: Orderable, b: Orderable) =>
  (a.homeOrder ?? LAST) - (b.homeOrder ?? LAST) || byCategoryOrder(a, b);

export const byAllOrder = (a: Orderable, b: Orderable) =>
  (a.allOrder ?? LAST) - (b.allOrder ?? LAST) ||
  Number(a.category !== "app") - Number(b.category !== "app") ||
  byCategoryOrder(a, b);
