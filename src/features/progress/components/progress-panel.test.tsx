import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HistoryPoint } from "../logic";

// The chart library is loaded lazily in the app; the panel's own behaviour is what is tested here.
vi.mock("./progress-chart-lazy", () => ({
  ProgressChartLazy: ({ data }: { data: { value: number }[] }) => (
    <div data-testid="chart">{data.map((d) => d.value).join(",")}</div>
  ),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProgressPanel } from "./progress-panel";

const pt = (date: string, weight: number, unit: "kg" | "lb" = "kg"): HistoryPoint => ({
  sessionId: `s-${date}-${weight}`,
  date,
  weight,
  unit,
  weightKg: unit === "lb" ? Math.round(weight * 0.45359237 * 1000) / 1000 : weight,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 14, 12, 0, 0)); // 14 Dec 2026, local time
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const history = [
  pt("2026-05-01", 40),
  pt("2026-10-20", 45),
  pt("2026-12-02", 47.5),
  pt("2026-12-10", 50),
  pt("2026-12-13", 55),
];

describe("ProgressPanel", () => {
  it("shows latest, previous, change and personal best from the whole history", () => {
    render(<ProgressPanel points={history} unit="kg" convention="machine_stack" truncated={false} />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("55 kg");
    expect(text).toContain("+5 kg");
    expect(text).toContain("Heavier than last time");
    expect(screen.getByText("Personal best").parentElement?.textContent).toContain("55 kg");
    expect(screen.getByText("Previous").parentElement?.textContent).toContain("50 kg");
  });

  it("narrows the chart and list by range but keeps the all-time stats", () => {
    render(<ProgressPanel points={history} unit="kg" convention="machine_stack" truncated={false} />);
    expect(screen.getByTestId("chart").textContent).toBe("40,45,47.5,50,55");
    fireEvent.click(screen.getByRole("button", { name: "7 days" }));
    expect(screen.getByTestId("chart").textContent).toBe("50,55"); // 10 and 13 Dec are within 7 days of 14 Dec
    fireEvent.click(screen.getByRole("button", { name: "30 days" }));
    expect(screen.getByTestId("chart").textContent).toBe("47.5,50,55");
    fireEvent.click(screen.getByRole("button", { name: "3 months" }));
    expect(screen.getByTestId("chart").textContent).toBe("45,47.5,50,55");
    fireEvent.click(screen.getByRole("button", { name: "6 months" }));
    expect(screen.getByTestId("chart").textContent).toBe("45,47.5,50,55"); // 1 May is just over six months back
    fireEvent.click(screen.getByRole("button", { name: "All time" }));
    expect(screen.getByTestId("chart").textContent).toBe("40,45,47.5,50,55");
    // the previous/best numbers did not change with the range
    expect(screen.getByText("Previous").parentElement?.textContent).toContain("50 kg");
    expect(screen.getByRole("button", { name: "All time" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("says so, and draws nothing, when a range has no workouts", () => {
    render(
      <ProgressPanel
        points={[pt("2026-01-05", 40)]}
        unit="kg"
        convention="machine_stack"
        truncated={false}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "7 days" }));
    expect(screen.queryByTestId("chart")).toBeNull();
    expect(document.body.textContent).toContain("No workouts with this exercise");
    // the all-time stats are still real
    expect(screen.getByText("Latest").parentElement?.textContent).toContain("40 kg");
  });

  it("lists newest first, marks records and shows the change against the workout before", () => {
    render(<ProgressPanel points={history} unit="kg" convention="machine_stack" truncated={false} />);
    const rows = within(screen.getByRole("list", { name: "Workout history" })).getAllByRole("listitem");
    expect(rows).toHaveLength(5);
    expect(rows[0].textContent).toContain("13 Dec 2026");
    expect(rows[0].textContent).toContain("55 kg");
    expect(rows[0].textContent).toContain("Record");
    expect(rows[0].textContent).toContain("+5 kg");
    expect(rows[4].textContent).toContain("First time");
    expect(rows[4].textContent).not.toContain("Record");
    expect(rows[0].querySelector("a")?.getAttribute("href")).toBe("/workout/session/s-2026-12-13-55");
  });

  it("a reduced weight is shown as a decline, never hidden, and is not a record", () => {
    const pts = [pt("2026-12-02", 60), pt("2026-12-09", 55)];
    render(<ProgressPanel points={pts} unit="kg" convention="machine_stack" truncated={false} />);
    const rows = within(screen.getByRole("list", { name: "Workout history" })).getAllByRole("listitem");
    expect(rows[0].textContent).toContain("−5 kg");
    expect(rows[0].textContent).not.toContain("Record");
    expect(screen.getByTestId("chart").textContent).toBe("60,55");
  });

  it("assisted exercise: lower is the best and counts as the record", () => {
    const pts = [pt("2026-12-02", 30), pt("2026-12-09", 25)];
    render(<ProgressPanel points={pts} unit="kg" convention="assistance" truncated={false} />);
    expect(screen.getByText("Personal best").parentElement?.textContent).toContain("25 kg");
    expect(document.body.textContent).toContain("Less assistance than last time");
  });

  it("pages long histories ten at a time", () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      pt(`2026-12-${String(i + 1).padStart(2, "0")}`, 40 + i),
    );
    render(<ProgressPanel points={many} unit="kg" convention="machine_stack" truncated={false} />);
    const list = () => within(screen.getByRole("list", { name: "Workout history" })).getAllByRole("listitem");
    expect(list()).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: /Show more \(15 older\)/ }));
    expect(list()).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: /Show more \(5 older\)/ }));
    expect(list()).toHaveLength(25);
    expect(screen.queryByRole("button", { name: /Show more/ })).toBeNull();
  });

  it("shows entries in the unit they were typed and the equivalent in the preferred unit", () => {
    render(
      <ProgressPanel
        points={[pt("2026-12-02", 100, "lb"), pt("2026-12-09", 50)]}
        unit="kg"
        convention="machine_stack"
        truncated={false}
      />,
    );
    const rows = within(screen.getByRole("list", { name: "Workout history" })).getAllByRole("listitem");
    expect(rows[1].textContent).toContain("100 lb");
    expect(rows[1].textContent).toContain("≈ 45.36 kg");
    expect(screen.getByTestId("chart").textContent).toBe("45.36,50");
  });

  it("mentions when only the latest 1,000 workouts are drawn", () => {
    render(<ProgressPanel points={history} unit="kg" convention="machine_stack" truncated />);
    expect(document.body.textContent).toContain("latest 1,000 workouts");
  });
});
