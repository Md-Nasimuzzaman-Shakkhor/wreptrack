import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CommunityCountBadge } from "./community-count-badge";

describe("CommunityCountBadge", () => {
  it("renders nothing when the count is unavailable (never a fake number)", () => {
    const { container } = render(<CommunityCountBadge count={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows an accessible loading skeleton without any digits", () => {
    render(<CommunityCountBadge count="loading" />);
    expect(screen.getByRole("status", { name: /loading member count/i })).toBeInTheDocument();
    expect(screen.queryByText(/\d/)).toBeNull();
  });

  it("formats a real count with thousands separators and a MEMBERS label", () => {
    render(<CommunityCountBadge count={1284} />);
    expect(screen.getAllByText("1,284").length).toBeGreaterThan(0);
    expect(screen.getByText(/members/i)).toBeInTheDocument();
  });

  it("keeps a genuine zero visible (0 is real; null is 'unknown')", () => {
    render(<CommunityCountBadge count={0} />);
    expect(screen.getAllByText("0").length).toBeGreaterThan(0);
  });
});
