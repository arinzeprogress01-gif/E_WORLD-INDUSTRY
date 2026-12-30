import test from "node:test";
import assert from "node:assert/strict";
import { NEXUS_OBJECT_TYPES } from "../src/modules/nexus/object-types.js";

test("canonical Nexus object types cover every implemented world workflow", () => {
  const required = ["business", "product", "transaction", "opportunity", "event", "credential", "project", "article", "community", "course", "campaign", "agriculture", "media", "sports", "task", "service", "application"];
  for (const type of required) assert.ok(NEXUS_OBJECT_TYPES.includes(type), `missing ${type}`);
  assert.equal(new Set(NEXUS_OBJECT_TYPES).size, NEXUS_OBJECT_TYPES.length, "object types must be unique");
});
