import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewBoundary } from "./PreviewBoundary";

function Boom(): React.ReactNode {
  throw new Error("RangeError stand-in");
}

afterEach(() => vi.restoreAllMocks());

describe("PreviewBoundary", () => {
  it("passes children through when nothing throws", () => {
    render(
      <PreviewBoundary>
        <p>미리보기 내용</p>
      </PreviewBoundary>,
    );
    expect(screen.getByText("미리보기 내용")).toBeInTheDocument();
  });

  it("shows a fallback instead of unmounting the page when a child throws", () => {
    // React logs the caught error; silence it so the run stays readable.
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <div>
          <form data-testid="the-form">
            <input defaultValue="사용자가 입력한 내용" />
          </form>
          <PreviewBoundary>
            <Boom />
          </PreviewBoundary>
        </div>,
      ),
    ).not.toThrow();

    // The fallback replaced only the preview...
    expect(screen.getByText("미리보기를 그리지 못했어요.")).toBeInTheDocument();
    // ...and the form the couple is filling in survived.
    expect(screen.getByTestId("the-form")).toBeInTheDocument();
    expect(screen.getByDisplayValue("사용자가 입력한 내용")).toBeInTheDocument();
  });
});
