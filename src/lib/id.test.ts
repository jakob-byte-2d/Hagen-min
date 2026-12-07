import { describe, expect, it } from "vitest";
import { nyId } from "./id";

const UUID4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("nyId", () => {
  it("lager unike UUID-er", () => {
    const a = nyId();
    expect(a).toMatch(UUID4);
    expect(nyId()).not.toBe(a);
  });

  it("virker uten randomUUID (http)", () => {
    const opprinnelig = Object.getOwnPropertyDescriptor(crypto, "randomUUID");
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true, writable: true });
    try {
      expect(typeof crypto.randomUUID).toBe("undefined");
      const ider = new Set(Array.from({ length: 50 }, nyId));
      expect(ider.size).toBe(50);
      for (const id of ider) expect(id).toMatch(UUID4);
    } finally {
      if (opprinnelig) Object.defineProperty(crypto, "randomUUID", opprinnelig);
      else delete (crypto as { randomUUID?: unknown }).randomUUID;
    }
    expect(typeof crypto.randomUUID).toBe("function");
  });
});
