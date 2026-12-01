// The three service guides. `product` is the single-book product; the bundle opens all three.
export const BUNDLE_ID = "bundle-books";
export const UPDATED = "Updated till Dec 2026";

export const books = [
  { slug: "army", product: "book-army", match: /army/i, short: "Army", title: "Indian Army: Complete Guide", pages: 60, accent: "#9bd45a", blurb: "Role, history, commands, ranks, equipment and likely interview questions." },
  { slug: "navy", product: "book-navy", match: /navy/i, short: "Navy", title: "Indian Navy: Complete Guide", pages: 30, accent: "#6db4ff", blurb: "Organisation, ships and submarines, ranks, traditions and interview questions." },
  { slug: "air-force", product: "book-airforce", match: /air\s?force/i, short: "Air Force", title: "Indian Air Force: Complete Guide", pages: 52, accent: "#ffd21f", blurb: "Commands, aircraft, ranks, the new ensign and interview questions." },
] as const;

export const bookByProduct = (id: string) => books.find((b) => b.product === id);
