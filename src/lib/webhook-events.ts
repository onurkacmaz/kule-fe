/** The group of an event: "monitor" for "monitor.down". */
export function eventGroup(event: string): string {
  return event.split(".")[0];
}

/** Events by group, in catalogue order. */
export function groupEvents(catalogue: string[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();

  for (const event of catalogue) {
    const group = eventGroup(event);
    groups.set(group, [...(groups.get(group) ?? []), event]);
  }

  return groups;
}

/** Concrete events a subscription covers: "*" and "monitor.*" are expanded against the catalogue. */
export function expandEvents(subscribed: string[], catalogue: string[]): Set<string> {
  const selected = new Set<string>();

  for (const pattern of subscribed) {
    if (pattern === "*") {
      catalogue.forEach((event) => selected.add(event));
    } else if (pattern.endsWith(".*")) {
      const prefix = pattern.slice(0, -1);
      catalogue.filter((event) => event.startsWith(prefix)).forEach((event) => selected.add(event));
    } else {
      selected.add(pattern);
    }
  }

  return selected;
}

/**
 * What to subscribe to for a selection: every event is "*", a whole group is
 * "group.*" so events added to it later are delivered too, the rest stay as is.
 */
export function compressEvents(selected: Set<string>, catalogue: string[]): string[] {
  if (catalogue.length > 0 && catalogue.every((event) => selected.has(event))) {
    return ["*"];
  }

  const result: string[] = [];
  const covered = new Set<string>();

  for (const [group, events] of groupEvents(catalogue)) {
    if (events.length > 1 && events.every((event) => selected.has(event))) {
      result.push(`${group}.*`);
      events.forEach((event) => covered.add(event));
    }
  }

  for (const event of selected) {
    if (!covered.has(event)) {
      result.push(event);
    }
  }

  return result;
}
