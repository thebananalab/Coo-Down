import { expect, it } from "vitest";
import { countUrl } from "../analytics";

it("builds GoatCounter hits", () => {
  const e = new URL(countUrl("demo", { path: "reto_enviado", event: true }));
  expect(e.origin + e.pathname).toBe("https://demo.goatcounter.com/count");
  expect(e.searchParams.get("p")).toBe("reto_enviado");
  expect(e.searchParams.get("e")).toBe("true");
  const v = new URL(countUrl("demo", { path: "/", referrer: "https://t.co/x", src: "tik tok" }));
  expect(v.searchParams.get("e")).toBeNull();
  expect(v.searchParams.get("r")).toBe("https://t.co/x");
  expect(v.searchParams.get("q")).toBe("?utm_source=tik%20tok");
});
