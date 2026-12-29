import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

export const dynamic = "force-dynamic";

const MAX = { name: 100, email: 254, message: 5000 };
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const field = (k: keyof typeof MAX) => (typeof body?.[k] === "string" ? body[k].trim() : "");
  // The name goes in the subject and the address in Reply-To, so both stay on one line.
  const name = field("name").replace(/\s+/g, " ");
  const email = field("email");
  const message = field("message");

  if (!name || !email || !message) return bad("Missing fields");
  if (name.length > MAX.name || email.length > MAX.email || message.length > MAX.message) return bad("Too long");
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return bad("Check the email address");

  // ponytail: no rate limit here, a counter in memory does not survive serverless. Use a Vercel firewall rule on this path.
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "Portfolio Contact <onboarding@resend.dev>",
      to: "ibadullahzuberi@gmail.com",
      subject: `Portfolio message from ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
      replyTo: email,
    });
    if (error) throw new Error(error.message);
  } catch (err) {
    console.error("contact form:", err);
    return NextResponse.json({ error: "email service problem" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
