import test from "node:test";
import assert from "node:assert/strict";
import { createObjectSchema, shareObjectSchema } from "../src/modules/nexus/nexus.validator.js";

test("Nexus accepts supported typed private objects", () => {
  const result = createObjectSchema.safeParse({ objectType: "opportunity", title: "Solar technician role", originWorld: "opportunities", payload: { employer: "Example" } });
  assert.equal(result.success, true);
  assert.equal(result.data.visibility, "private");
});

test("Nexus sharing requires explicit recipients and a view/edit permission", () => {
  assert.equal(shareObjectSchema.safeParse({ userIds: ["64b000000000000000000001"], permission: "view" }).success, true);
  assert.equal(shareObjectSchema.safeParse({ userIds: [], permission: "view" }).success, false);
});
