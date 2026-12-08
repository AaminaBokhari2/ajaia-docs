import { describe, expect, it } from "vitest";
import { can, getRole } from "../lib/permissions";

describe("getRole", () => {
  const doc = { ownerId: "alice" };
  it("makes the owner the owner", () => expect(getRole(doc, "alice")).toBe("owner"));
  it("uses the share role for other users", () => expect(getRole(doc, "bob", "viewer")).toBe("viewer"));
  it("gives no access without a share", () => expect(getRole(doc, "carol", null)).toBeNull());
});

describe("can", () => {
  it("lets only the owner rename, delete and share", () => {
    for (const action of ["rename", "delete", "share"] as const) {
      expect(can("owner", action)).toBe(true);
      expect(can("editor", action)).toBe(false);
      expect(can("viewer", action)).toBe(false);
    }
  });
  it("lets editors edit but not viewers", () => {
    expect(can("editor", "edit")).toBe(true);
    expect(can("viewer", "edit")).toBe(false);
  });
  it("denies everything without a role", () => expect(can(null, "view")).toBe(false));
});
