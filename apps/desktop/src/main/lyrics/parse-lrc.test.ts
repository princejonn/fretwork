import { describe, expect, it } from "vitest";
import { parseLrc } from "./parse-lrc";

describe("parseLrc", () => {
  it("parses centisecond and millisecond timestamps", () => {
    const lrc = ["[00:01.50]alpha", "[00:02.125]beta", "[01:00.00]gamma"].join("\n");

    expect(parseLrc(lrc)).toEqual([
      { time: 1500, text: "alpha" },
      { time: 2125, text: "beta" },
      { time: 60_000, text: "gamma" },
    ]);
  });

  it("accepts the `:` fraction separator and a missing fraction", () => {
    expect(parseLrc("[00:10:25]alpha\n[00:12]beta")).toEqual([
      { time: 10_250, text: "alpha" },
      { time: 12_000, text: "beta" },
    ]);
  });

  it("emits one line per timestamp when several share a line", () => {
    expect(parseLrc("[00:05.00][01:05.00][02:05.00]repeated")).toEqual([
      { time: 5_000, text: "repeated" },
      { time: 65_000, text: "repeated" },
      { time: 125_000, text: "repeated" },
    ]);
  });

  it("sorts by time regardless of file order", () => {
    const lrc = ["[00:09.00]third", "[00:01.00]first", "[00:05.00]second"].join("\n");

    expect(parseLrc(lrc).map((line) => line.text)).toEqual(["first", "second", "third"]);
  });

  it("strips metadata tags instead of emitting them as lyrics", () => {
    const lrc = [
      "[ar:Fixture Artist]",
      "[ti:Fixture Song]",
      "[al:Fixture Album]",
      "[length:03:21]",
      "[00:01.00]alpha",
    ].join("\n");

    expect(parseLrc(lrc)).toEqual([{ time: 1000, text: "alpha" }]);
  });

  it("strips enhanced-LRC word timings from the text", () => {
    expect(parseLrc("[00:01.00]<00:01.00>alpha <00:01.50>beta")).toEqual([
      { time: 1000, text: "alpha beta" },
    ]);
  });

  it("honours an [offset:] tag — a positive offset makes the lyrics appear sooner", () => {
    expect(parseLrc("[offset:+500]\n[00:02.00]alpha")).toEqual([
      { time: 1500, text: "alpha" },
    ]);
    expect(parseLrc("[offset:-500]\n[00:02.00]alpha")).toEqual([
      { time: 2500, text: "alpha" },
    ]);
  });

  it("applies the caller's offsetMs on top of the tag — positive moves lyrics later", () => {
    expect(parseLrc("[00:02.00]alpha", { offsetMs: 250 })).toEqual([
      { time: 2250, text: "alpha" },
    ]);
    expect(parseLrc("[offset:+1000]\n[00:02.00]alpha", { offsetMs: 250 })).toEqual([
      { time: 1250, text: "alpha" },
    ]);
  });

  it("never produces a negative time", () => {
    expect(parseLrc("[00:00.50]alpha", { offsetMs: -5000 })).toEqual([
      { time: 0, text: "alpha" },
    ]);
  });

  it("returns [] for an empty LRC", () => {
    expect(parseLrc("")).toEqual([]);
    expect(parseLrc("   \n\n  ")).toEqual([]);
  });

  it("returns [] when no line carries a timestamp", () => {
    expect(parseLrc("alpha\nbeta\n[ar:Fixture Artist]")).toEqual([]);
  });

  it("drops timestamps with no text after them (instrumental gaps)", () => {
    expect(parseLrc("[00:01.00]\n[00:02.00]alpha\n[00:03.00]   ")).toEqual([
      { time: 2000, text: "alpha" },
    ]);
  });

  it("collapses whitespace and handles CRLF input", () => {
    expect(parseLrc("[00:01.00]  alpha   beta \r\n[00:02.00]gamma\r\n")).toEqual([
      { time: 1000, text: "alpha beta" },
      { time: 2000, text: "gamma" },
    ]);
  });
});
