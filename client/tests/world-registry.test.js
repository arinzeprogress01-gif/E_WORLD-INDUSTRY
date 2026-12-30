import test from "node:test";
import assert from "node:assert/strict";
import { WORLD_REGISTRY, getConnectedWorlds, getWorldById } from "../src/worlds/world-registry.js";

test("the ecosystem exposes the full fifteen-world navigation registry", () => {
  assert.equal(WORLD_REGISTRY.length, 15);
  for (const id of ["social", "chats", "entertainment", "news", "sports", "community", "learning", "finance", "safesign", "opportunities", "marketplace", "business", "agriculture", "technology", "discover"]) {
    assert.ok(getWorldById(id), `missing world: ${id}`);
  }
});

test("every declared world connection resolves to a registered world", () => {
  for (const world of WORLD_REGISTRY) {
    const connected = getConnectedWorlds(world.id);
    assert.equal(connected.length, world.connections.length, `${world.id} has an invalid connection`);
    assert.ok(connected.every(item => item.id !== world.id), `${world.id} links to itself`);
  }
});
