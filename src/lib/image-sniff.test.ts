import { describe, expect, it } from "vitest";
import { sniffImage } from "./image-sniff";

const bytes = (...n: number[]) => new Uint8Array(n);

describe("sniffImage", () => {
  it("detects png, jpeg and webp from magic bytes", () => {
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.mime).toBe("image/png");
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe("image/jpeg");
    expect(sniffImage(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))?.mime).toBe(
      "image/webp",
    );
  });
  it("rejects scripts, html and svg pretending to be images", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<?php echo 1;"))).toBeNull();
    expect(sniffImage(bytes())).toBeNull();
  });
});
