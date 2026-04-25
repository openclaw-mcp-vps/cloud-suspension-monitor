import { Resend } from "resend";

export async function sendEmailAlert(input: {
  subject: string;
  title: string;
  details: string;
  recommendations: string[];
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.ALERT_EMAIL_TO;
  const from = process.env.RESEND_FROM ?? "Cloud Suspension Monitor <alerts@cloud-suspension-monitor.com>";

  if (!apiKey || !recipient) {
    return {
      sent: false,
      reason: "RESEND_API_KEY or ALERT_EMAIL_TO is not configured.",
    };
  }

  try {
    const resend = new Resend(apiKey);

    await resend.emails.send({
      from,
      to: [recipient],
      subject: input.subject,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5">
          <h2>${input.title}</h2>
          <p>${input.details}</p>
          <h3>Recommended actions</h3>
          <ul>
            ${input.recommendations.map((recommendation) => `<li>${recommendation}</li>`).join("")}
          </ul>
        </div>
      `,
    });

    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: (error as Error).message,
    };
  }
}
