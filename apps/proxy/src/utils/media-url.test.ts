import { describe, expect, it } from "vitest";
import { config } from "../pylon/config.js";
import { downloadUrl, videoDownloadUrl } from "./media-url.js";

const base = config.media.baseUrl;

describe("downloadUrl", () => {
  it("is the plain <md5>.sng when the chart has no video background", () => {
    expect(downloadUrl("abc", false)).toBe(`${base}/abc.sng`);
  });

  it("strips the video by default when the chart HAS a video background", () => {
    expect(downloadUrl("abc", true)).toBe(`${base}/abc_novideo.sng`);
  });
});

describe("videoDownloadUrl", () => {
  // enchor serves the with-video chart at the plain un-suffixed URL (verified live: it 200s and is
  // 10–30x the `_novideo` size). This is the opt-in the `downloadVideos` setting selects.
  it("is the un-suffixed <md5>.sng when the chart has a video background", () => {
    expect(videoDownloadUrl("abc", true)).toBe(`${base}/abc.sng`);
  });

  it("is null when the chart has no video background (nothing extra to fetch)", () => {
    expect(videoDownloadUrl("abc", false)).toBeNull();
  });

  it("is null when the chart has no md5 (pre-md5 rows)", () => {
    expect(videoDownloadUrl(null, true)).toBeNull();
  });

  it("differs from the default download for a video chart", () => {
    expect(videoDownloadUrl("abc", true)).not.toBe(downloadUrl("abc", true));
  });
});
