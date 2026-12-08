// The only place access rules live. Pure functions, so they are easy to test.
export type Role = "owner" | "editor" | "viewer";
export type Action = "view" | "edit" | "rename" | "delete" | "share";

const ALLOWED: Record<Role, Action[]> = {
  owner: ["view", "edit", "rename", "delete", "share"],
  editor: ["view", "edit"],
  viewer: ["view"],
};

export function getRole(
  doc: { ownerId: string },
  userId: string,
  shareRole?: "editor" | "viewer" | null
): Role | null {
  if (doc.ownerId === userId) return "owner";
  return shareRole ?? null;
}

export function can(role: Role | null, action: Action): boolean {
  return role !== null && ALLOWED[role].includes(action);
}
