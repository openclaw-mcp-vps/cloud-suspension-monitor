import { WebClient } from "@slack/web-api";

export async function sendSlackAlert(input: {
  title: string;
  details: string;
  riskScore: number;
  recommendations: string[];
}) {
  const token = process.env.SLACK_BOT_TOKEN;
  const channel = process.env.SLACK_CHANNEL_ID;

  if (!token || !channel) {
    return {
      sent: false,
      reason: "SLACK_BOT_TOKEN or SLACK_CHANNEL_ID is not configured.",
    };
  }

  try {
    const client = new WebClient(token);

    await client.chat.postMessage({
      channel,
      text: `${input.title} (risk score ${input.riskScore})`,
      blocks: [
        {
          type: "header",
          text: {
            type: "plain_text",
            text: input.title,
          },
        },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `${input.details}\n*Risk score:* ${input.riskScore}`,
          },
        },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*Recommended actions*\n${input.recommendations
              .map((recommendation, index) => `${index + 1}. ${recommendation}`)
              .join("\n")}`,
          },
        },
      ],
    });

    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: (error as Error).message,
    };
  }
}
