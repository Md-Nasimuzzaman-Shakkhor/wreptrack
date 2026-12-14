import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { HomeOverview } from "./home-overview";

const s = (id: string, date: string, title = "Pull Day", exercises = 3) => ({ id, date, title, exercises });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 16, 12, 0, 0)); // Wednesday 16 Dec 2026, the phone's local date
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// week of today = Mon 14 – Sun 20 Dec
const sessions = [
  s("a", "2026-12-15"),
  s("b", "2026-12-14", "Push Day"),
  s("c", "2026-12-14", "Legs", 4),
  s("d", "2026-12-13"), // the Sunday BEFORE this week
  s("e", "2026-11-30"),
];

const renderIt = (target = 3, list = sessions) =>
  render(<HomeOverview serverToday="2026-12-16" target={target} monthsBack={12} sessions={list} />);

describe("HomeOverview", () => {
  it("counts every workout of this Monday–Sunday week against the target", () => {
    renderIt(3);
    const week = screen.getByRole("region", { name: "This week" });
    expect(week.textContent).toContain("3 / 3");
    expect(week.textContent).toContain("100%");
    expect(within(week).getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
  });

  it("caps consistency at 100% and never divides by a missing target", () => {
    renderIt(2);
    expect(screen.getByRole("region", { name: "This week" }).textContent).toContain("100%");
    cleanup();
    renderIt(5);
    expect(screen.getByRole("region", { name: "This week" }).textContent).toContain("60%");
  });

  it("a real zero stays a real zero", () => {
    renderIt(3, []);
    expect(screen.getByRole("region", { name: "This week" }).textContent).toContain("0 / 3");
    expect(screen.getByRole("region", { name: "This month" }).textContent).toContain("0");
  });

  it("counts this calendar month only", () => {
    renderIt();
    expect(screen.getByRole("region", { name: "This month" }).textContent).toContain("4"); // 15, 14, 14, 13 Dec (30 Nov is last month)
  });

  it("marks workout days, today, and doubles in the spoken label", () => {
    renderIt();
    expect(screen.getByRole("button", { name: "14 December 2026, 2 workouts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "15 December 2026, 1 workout" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "16 December 2026, today" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "17 December 2026" })).toBeInTheDocument();
  });

  it("opens a day's workouts with links, and says plainly when there were none", () => {
    renderIt();
    fireEvent.click(screen.getByRole("button", { name: "14 December 2026, 2 workouts" }));
    const panel = screen.getByRole("region", { name: "Workouts on 14 December 2026" });
    expect(within(panel).getAllByRole("link")).toHaveLength(2);
    expect(within(panel).getByRole("link", { name: /Legs/ }).getAttribute("href")).toBe("/workout/session/c");
    fireEvent.click(screen.getByRole("button", { name: "17 December 2026" }));
    expect(screen.getByRole("region", { name: "Workouts on 17 December 2026" }).textContent).toContain(
      "No completed workout was recorded",
    );
  });

  it("moves between months, never beyond this month and never further back than a year", () => {
    renderIt();
    const next = screen.getByRole("button", { name: "Next month" });
    expect(next).toBeDisabled(); // already on the current month
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("heading", { name: "November 2026" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "30 November 2026, 1 workout" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled();
    for (let i = 0; i < 11; i++) fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("heading", { name: "December 2025" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled();
  });

  it("uses the phone's own date for 'this week', not the server's", () => {
    // the server thinks it is still 13 Dec (UTC) but the phone says 16 Dec: the phone wins
    render(<HomeOverview serverToday="2026-12-13" target={3} monthsBack={12} sessions={sessions} />);
    expect(screen.getByRole("button", { name: "16 December 2026, today" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "This week" }).textContent).toContain("3 / 3");
  });
});
