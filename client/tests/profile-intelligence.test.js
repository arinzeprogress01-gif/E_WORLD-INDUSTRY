import test from "node:test";
import assert from "node:assert/strict";
import { buildMemberIntelligence } from "../src/dashboard/profile-intelligence.js";

test("keeps the member's explicit archetype instead of inferring a different identity from interests", () => {
  const result = buildMemberIntelligence({
    archetype: "thinker",
    avatar: "creator",
    experienceStyle: "Dynamic & exploratory",
    interests: ["Business", "Art & Design", "Music"],
    goals: ["Build a business", "Create things"],
  }, { displayName: "Ada Member" });

  assert.equal(result.archetype, "thinker");
  assert.equal(result.archetypeLabel, "Thinker");
  assert.equal(result.experienceStyle, "Dynamic & exploratory");
  assert.ok(result.rankedWorldIds.includes("marketplace"));
  assert.ok(result.rankedWorldIds.includes("entertainment"));
});

test("different onboarding choices produce different personal-world configurations", () => {
  const thinker = buildMemberIntelligence({
    archetype: "thinker", experienceStyle: "Focused & productive",
    interests: ["Technology", "Science", "Learning"], goals: ["Learn new skills", "Stay informed"],
  });
  const creator = buildMemberIntelligence({
    archetype: "creator", experienceStyle: "Creative & expressive",
    interests: ["Art & Design", "Music", "Fashion"], goals: ["Create things", "Meet people"],
  });

  assert.notDeepEqual(thinker.rankedWorldIds, creator.rankedWorldIds);
  assert.notEqual(thinker.layout, creator.layout);
  assert.notDeepEqual(thinker.palette, creator.palette);
  assert.equal(thinker.layout, "observatory");
  assert.equal(creator.layout, "spiral");
});

test("keeps all fifteen worlds reachable while applying age-aware recommendation ranking", () => {
  const profile = buildMemberIntelligence({
    ageGroup: "Under 13", archetype: "explorer", experienceStyle: "Calm & minimal",
    interests: ["Business", "Technology", "Travel"], goals: ["Build a business"],
  });
  assert.equal(profile.rankedWorldIds.length, 15);
  assert.ok(profile.rankedWorldIds.includes("chats"));
  assert.ok(profile.rankedWorldIds.includes("finance"));
  assert.ok(profile.rankedWorldIds.includes("safesign"));
  assert.ok(profile.rankedWorldIds.includes("business"));
  assert.ok(profile.rankedWorldIds.includes("agriculture"));
  assert.equal(profile.layout, "constellation");
});


test("the same experience style still produces a distinct spatial identity for each archetype", () => {
  const thinker = buildMemberIntelligence({ archetype: "thinker", experienceStyle: "Dynamic & exploratory", interests: ["Learning", "Science", "Technology"], goals: ["Learn new skills"] });
  const athlete = buildMemberIntelligence({ archetype: "athlete", experienceStyle: "Dynamic & exploratory", interests: ["Sports", "Community", "Gaming"], goals: ["Meet people"] });
  assert.notEqual(thinker.layout, athlete.layout);
  assert.equal(thinker.layout, "observatory");
  assert.equal(athlete.layout, "kinetic");
});

test("the same archetype still changes its atmosphere when the member chooses a different experience style", () => {
  const calm = buildMemberIntelligence({ archetype: "thinker", experienceStyle: "Calm & minimal", interests: ["Learning", "Science", "Technology"], goals: ["Learn new skills"] });
  const expressive = buildMemberIntelligence({ archetype: "thinker", experienceStyle: "Creative & expressive", interests: ["Learning", "Science", "Technology"], goals: ["Learn new skills"] });
  assert.notDeepEqual(calm.palette, expressive.palette);
  assert.notEqual(calm.density, expressive.density);
  assert.notEqual(calm.motion, expressive.motion);
});

test("each archetype receives its own spatial structure", () => {
  const archetypes = ["thinker", "creator", "explorer", "athlete", "dreamer", "robot"];
  const layouts = archetypes.map((archetype) => buildMemberIntelligence({ archetype }).layout);
  assert.equal(new Set(layouts).size, archetypes.length);
});

test("each experience atmosphere changes the visual treatment", () => {
  const styles = ["Dynamic & exploratory", "Creative & expressive", "Focused & productive", "Calm & minimal"];
  const configurations = styles.map((experienceStyle) => buildMemberIntelligence({ archetype: "thinker", experienceStyle }));
  assert.equal(new Set(configurations.map((item) => item.experienceId)).size, styles.length);
  assert.equal(new Set(configurations.map((item) => item.density)).size, styles.length);
  assert.equal(new Set(configurations.map((item) => item.motion)).size, styles.length);
});
