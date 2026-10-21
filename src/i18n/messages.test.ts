import { type MessageFormatElement, parse, TYPE } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import tr from "../../messages/tr.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? { ...all, [path]: value } : { ...all, ...flatten(value, path) };
  }, {});
}

/** Argument and tag names a message uses, e.g. count, name and <code>, from its ICU syntax. */
function placeholders(message: string): string[] {
  const names = new Set<string>();

  const visit = (elements: MessageFormatElement[]) => {
    for (const element of elements) {
      if (element.type === TYPE.tag) {
        names.add(`<${element.value}>`);
        visit(element.children);
      } else if (element.type === TYPE.plural || element.type === TYPE.select) {
        names.add(element.value);
        Object.values(element.options).forEach((option) => visit(option.value));
      } else if ("value" in element && element.type !== TYPE.literal) {
        names.add(element.value);
      }
    }
  };

  visit(parse(message));
  return [...names].sort();
}

const english = flatten(en as Tree);
const turkish = flatten(tr as Tree);

describe("messages", () => {
  it("have the same keys in every language", () => {
    expect(Object.keys(turkish).sort()).toEqual(Object.keys(english).sort());
  });

  it("use the same arguments and tags in every language", () => {
    const mismatches = Object.keys(english).filter(
      (key) => JSON.stringify(placeholders(english[key])) !== JSON.stringify(placeholders(turkish[key] ?? "")),
    );
    expect(mismatches).toEqual([]);
  });

  it("have no empty messages", () => {
    const empty = [...Object.entries(english), ...Object.entries(turkish)].filter(([, value]) => value.trim() === "");
    expect(empty).toEqual([]);
  });
});
