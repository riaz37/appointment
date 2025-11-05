import AppointmentConfirmationEmail from "@/components/emails/AppointmentConfirmationEmail";
import transporter from "@/lib/nodemailer";
import { render } from "@react-email/render";
import type nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import { handleApiError, ValidationError } from "@/lib/errors/api-errors";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      userEmail,
      providerName,
      businessName,
      appointmentDate,
      appointmentTime,
      appointmentType,
      duration,
      price,
    } = body;

    // Support backward compatibility with doctorName
    const finalProviderName = providerName || body.doctorName;
    const finalBusinessName = businessName || body.businessName;

    // validate required fields
    if (!userEmail || !finalProviderName || !appointmentDate || !appointmentTime) {
      throw new ValidationError("Missing required fields: userEmail, providerName, appointmentDate, appointmentTime");
    }

    // Render React email component to HTML
    const emailHtml: string = await render(
      AppointmentConfirmationEmail({
        providerName: finalProviderName,
        businessName: finalBusinessName,
        appointmentDate,
        appointmentTime,
        appointmentType,
        duration,
        price,
      })
    );

    // Send the email using nodemailer
    const mailOptions: nodemailer.SendMailOptions = {
      from: process.env.SMTP_FROM || `AppointMe <${process.env.SMTP_USER}>`,
      to: userEmail,
      subject: "Appointment Confirmation - AppointMe",
      html: emailHtml,
    };

    const info = await transporter.sendMail(mailOptions);

    return NextResponse.json(
      { message: "Email sent successfully", messageId: info.messageId },
      { status: 200 }
    );
  } catch (error) {
    console.error("Email sending error:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}
