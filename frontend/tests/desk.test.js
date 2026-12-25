// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
it("reads local policies, asks a scoped question and saves its answer", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  window.scrollTo = vi.fn();
  window.matchMedia = () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  const fetchReal = globalThis.fetch;
  const calls = [];
  vi.stubGlobal("fetch", async (url, opts) => {
    if (opts?.body) calls.push(JSON.parse(opts.body));
    return await fetchReal(
      (process.env.DESK_TEST_SERVER || "http://127.0.0.1:8000") + url,
      { ...opts, signal: undefined },
    ); // jsdom signals belong to another realm
  });
  await import("../src/main.tsx");
  const click = async (name) =>
    fireEvent.click(await screen.findByRole("button", { name }));
  await click("Library");
  await click(/^Academic Attendance Policy/i);
  await click("Ask this document");
  await click("What is the minimum attendance requirement?");
  await screen.findByText("Policy sources");
  expect(calls[0].document_id).toEqual("DUAP-2024-01");
  await click("Save");
  fireEvent.click(within(screen.getByRole("navigation")).getByText("Saved"));
  expect(
    within(screen.getByRole("dialog")).getByText(
      "What is the minimum attendance requirement?",
    ),
  ).toBeTruthy();
  await click("Close");
  await click("New question");
  await click("How much is the supplementary exam fee?");
  await screen.findByText("Conflicting provisions");
  expect(document.querySelector(".compare").textContent).toContain("₹750");
  expect(document.querySelector(".compare").textContent).toContain("₹500");
}, 20000);
