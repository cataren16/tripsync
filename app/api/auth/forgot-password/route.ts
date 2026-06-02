import { NextResponse } from "next/server";
import crypto from "crypto";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function sendResetEmail(email: string, resetLink: string) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Missing RESEND_API_KEY");
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const { error } = await resend.emails.send({
    from: process.env.RESET_EMAIL_FROM || "TripSync <onboarding@resend.dev>",
    to: email,
    subject: "Resetare parolă TripSync",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2>Resetare parolă TripSync</h2>
        <p>Ai cerut resetarea parolei pentru contul tău.</p>
        <p>Apasă pe butonul de mai jos pentru a seta o parolă nouă.</p>
        <a href="${resetLink}" style="display:inline-block;background:#f97316;color:white;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:700;">
          Resetează parola
        </a>
        <p style="margin-top:20px;color:#64748b;font-size:13px;">
          Linkul expiră în 30 de minute. Dacă nu ai cerut această acțiune, ignoră emailul.
        </p>
      </div>
    `,
  });

  if (error) {
    console.log("Resend error:", error);
    throw new Error("Email could not be sent");
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { message: "Email is required" },
        { status: 400 }
      );
    }

    const genericResponse = NextResponse.json(
      {
        message:
          "Dacă există un cont cu acest email, vei primi un link de resetare.",
      },
      { status: 200 }
    );

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return genericResponse;
    }

    await prisma.passwordResetToken.deleteMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
    });

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetLink = `${appUrl}/reset-password?token=${rawToken}`;

    await sendResetEmail(user.email, resetLink);

    return genericResponse;
  } catch (error) {
    console.log("Forgot password error:", error);

    return NextResponse.json(
      { message: "Nu s-a putut trimite emailul de resetare." },
      { status: 500 }
    );
  }
}