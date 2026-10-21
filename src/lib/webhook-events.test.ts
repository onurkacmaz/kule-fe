import { describe, expect, it } from "vitest";

import { compressEvents, expandEvents, groupEvents } from "./webhook-events";

const catalogue = ["incident.acknowledged", "monitor.down", "monitor.up", "member.added", "member.removed"];

describe("groupEvents", () => {
  it("groups events by their prefix in catalogue order", () => {
    expect([...groupEvents(catalogue)]).toEqual([
      ["incident", ["incident.acknowledged"]],
      ["monitor", ["monitor.down", "monitor.up"]],
      ["member", ["member.added", "member.removed"]],
    ]);
  });
});

describe("expandEvents", () => {
  it("expands the wildcard to every event", () => {
    expect(expandEvents(["*"], catalogue)).toEqual(new Set(catalogue));
  });

  it("expands a group wildcard to the events of that group only", () => {
    expect(expandEvents(["monitor.*"], catalogue)).toEqual(new Set(["monitor.down", "monitor.up"]));
  });

  it("keeps single events, including ones the catalogue does not list", () => {
    expect(expandEvents(["member.added", "custom.event"], catalogue)).toEqual(
      new Set(["member.added", "custom.event"]),
    );
  });
});

describe("compressEvents", () => {
  it("subscribes to everything with a single wildcard", () => {
    expect(compressEvents(new Set(catalogue), catalogue)).toEqual(["*"]);
  });

  it("uses a group wildcard when every event of a group is chosen", () => {
    expect(compressEvents(new Set(["monitor.down", "monitor.up", "member.added"]), catalogue)).toEqual([
      "monitor.*",
      "member.added",
    ]);
  });

  it("keeps a single-event group as the event, not a wildcard", () => {
    expect(compressEvents(new Set(["incident.acknowledged"]), catalogue)).toEqual(["incident.acknowledged"]);
  });

  it("round-trips with expandEvents", () => {
    const subscribed = ["monitor.*", "member.removed"];
    expect(compressEvents(expandEvents(subscribed, catalogue), catalogue)).toEqual(subscribed);
  });

  it("returns nothing for an empty selection", () => {
    expect(compressEvents(new Set(), catalogue)).toEqual([]);
  });
});
