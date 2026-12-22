import { test, expect } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { AppErrorBoundary } from "./AppErrorBoundary.tsx";

function findAction(node, label) {
  if (!node || typeof node !== "object") return undefined;
  const children = node.props?.children;
  const items = Array.isArray(children) ? children.flat() : [children];
  if (items.includes(label)) return node.props.onClick;
  for (const child of items) { const action = findAction(child, label); if (action) return action; }
}

test("an app failure shows recovery without exposing the raw error", () => {
  const boundary = new AppErrorBoundary({ name: "Notes", onClose() {}, children: createElement("p", null, "Editor") });
  boundary.state = { ...boundary.state, ...AppErrorBoundary.getDerivedStateFromError(new Error("private diagnostic")) };
  const html = renderToStaticMarkup(boundary.render());
  expect(html).toContain("Notes hit a snag");
  expect(html).toContain("Try again");
  expect(html).not.toContain("private diagnostic");
});
test("retry resets only this app and close invokes its window control", () => {
  let closed = false;
  const boundary = new AppErrorBoundary({ name: "Notes", onClose() { closed = true; }, children: createElement("p", null, "Editor") });
  boundary.state = { failed: true, attempt: 0 };
  boundary.setState = updater => { boundary.state = { ...boundary.state, ...(typeof updater === "function" ? updater(boundary.state) : updater) }; };
  findAction(boundary.render(), "Close app")();
  expect(closed).toBe(true);
  findAction(boundary.render(), "Try again")();
  expect(boundary.state).toEqual({ failed: false, attempt: 1 });
  expect(renderToStaticMarkup(boundary.render())).toContain("Editor");
});
