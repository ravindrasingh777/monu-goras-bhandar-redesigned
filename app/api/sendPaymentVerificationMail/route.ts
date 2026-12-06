import { generatePaymentStatusEmail } from "@/lib/payment-status-template";
import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function POST(req: NextRequest) {
  try {
    const { orderId, orderStatus, paymentStatus, orderDetails } =
      await req.json();

    if (!orderId || !orderStatus || !paymentStatus) {
      return NextResponse.json(
        { success: false, message: "Missing required fields." },
        { status: 400 },
      );
    }

    // 3. Generate dynamic email.
    const { subject, html } = generatePaymentStatusEmail({
      orderDetails,
      orderStatus,
      paymentStatus,
    });

    // 4. Send email.
    await transporter.sendMail({
      from: `"Monu Goras Bhandar" <${process.env.EMAIL_USER}>`,
      to: orderDetails.email,
      subject,
      html,
    });

    return NextResponse.json({
      success: true,
      message: "Order and payment status updated. Email sent successfully.",
    });
  } catch (error) {
    console.error("Payment status email error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to send payment status email." },
      { status: 500 },
    );
  }
}
