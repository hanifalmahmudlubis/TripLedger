import { expect, test } from "vitest";
import { safePath } from "@/domain/safe-path";

test.each(["https://jahat.test", "//jahat.test", "/\\jahat.test", "/\t/jahat.test", "javascript:alert(1)", undefined, ["/a"]])("menolak %j", (value) => {
  expect(safePath(value)).toBe("/trip");
});
test("menerima alamat undangan", () => expect(safePath("/undangan/abc?x=1")).toBe("/undangan/abc?x=1"));
