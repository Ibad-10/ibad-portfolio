import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { POST } from "../app/api/contact/route"; // vi.mock below is hoisted above this

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({ Resend: class { emails = { send }; } }));

const good = { name: "Ada", email: "ada@example.com", message: "Hello\nthere" };
const post = (body: unknown) =>
  POST(new Request("http://x/api/contact", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }) as NextRequest);

beforeEach(() => {
  send.mockReset().mockResolvedValue({ error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("contact form", () => {
  it("sends a normal message", async () => {
    expect((await post(good)).status).toBe(200);
    expect(send.mock.calls[0][0]).toMatchObject({ replyTo: good.email, text: "From: Ada <ada@example.com>\n\nHello\nthere" });
  });
  it("refuses broken, wrong-type and oversized input without sending", async () => {
    const cases = ["{oops", null, [], "null", { ...good, name: ["a"] }, { ...good, message: { a: 1 } }, { ...good, message: "  " }, { ...good, name: "a".repeat(101) },
      { ...good, message: "a".repeat(5001) }, { ...good, email: "nope" }, { ...good, email: "a@b.co,c@d.co" }, { ...good, email: "a@b.co\nBcc: c@d.co" }];
    for (const c of cases) expect((await post(c)).status, JSON.stringify(c)).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
  it("keeps the subject on one line", async () => {
    await post({ ...good, name: "Ada\r\nBcc: x" });
    expect(send.mock.calls[0][0].subject).toBe("Portfolio message from Ada Bcc: x");
  });
  it("does not show the mail service's own error to visitors", async () => {
    send.mockResolvedValue({ error: { message: "secret detail" } });
    const r = await post(good);
    expect(r.status).toBe(500);
    expect(await r.text()).not.toContain("secret detail");
  });
});
