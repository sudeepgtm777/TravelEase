import validator from 'validator';

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

interface TemplateInput {
  subject: string;
  paragraphsBefore: string[];
  button: { label: string; url: string };
  paragraphsAfter: string[];
}

const STYLES = `
  body { background-color: #f6f6f6; font-family: sans-serif; -webkit-font-smoothing: antialiased; font-size: 14px; line-height: 1.4; margin: 0; padding: 0; }
  table { border-collapse: separate; width: 100%; }
  td { font-family: sans-serif; font-size: 14px; vertical-align: top; }
  .container { display: block; margin: 0 auto !important; max-width: 580px; padding: 10px; width: 580px; }
  .main { background: #ffffff; border-radius: 3px; width: 100%; }
  .wrapper { box-sizing: border-box; padding: 20px; }
  .footer { margin-top: 10px; text-align: center; width: 100%; color: #999999; font-size: 12px; }
  p { font-size: 14px; font-weight: normal; margin: 0 0 15px; }
  .btn { display: inline-block; background-color: #55c57a; border-radius: 5px; color: #ffffff; font-weight: bold; margin-bottom: 15px; padding: 12px 25px; text-decoration: none; }
  @media only screen and (max-width: 620px) {
    .container { padding: 0 !important; width: 100% !important; }
    .wrapper { padding: 10px !important; }
    p, .btn { font-size: 16px !important; }
  }
`;

const escape = (value: string) => validator.escape(value);
const paragraphs = (lines: string[]) =>
  lines.map((line) => `<p>${escape(line)}</p>`).join('\n');

function render(input: TemplateInput): EmailContent {
  const { subject, paragraphsBefore, button, paragraphsAfter } = input;

  const html = `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width" />
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <title>${escape(subject)}</title>
    <style>${STYLES}</style>
  </head>
  <body>
    <div class="container">
      <table class="main" role="presentation" cellpadding="0" cellspacing="0">
        <tr>
          <td class="wrapper">
            ${paragraphs(paragraphsBefore)}
            <a class="btn" href="${encodeURI(button.url)}" target="_blank">${escape(button.label)}</a>
            ${paragraphs(paragraphsAfter)}
          </td>
        </tr>
      </table>
      <div class="footer">TravelEase, Butwal, Rupandehi, Nepal</div>
    </div>
  </body>
</html>`;

  const text = [
    ...paragraphsBefore,
    `${button.label}: ${button.url}`,
    ...paragraphsAfter,
  ].join('\n\n');

  return { subject, html, text };
}

export const welcomeEmail = (firstName: string, url: string) =>
  render({
    subject: 'Welcome to the TravelEase!!',
    paragraphsBefore: [
      `Hi ${firstName},`,
      "Welcome to TravelEase, we're glad to have you 🙏",
      "We're all a big family here, so make sure to upload your user photo so we get to know you a bit better!",
    ],
    button: { label: 'Upload user photo', url },
    paragraphsAfter: [
      "If you need any help with booking your next tour, please don't hesitate to contact me!",
      '- Regards TravelEase',
    ],
  });

export const passwordResetEmail = (firstName: string, url: string) =>
  render({
    subject: 'Reset your TravelEase password (valid for 10 minutes)',
    paragraphsBefore: [
      `Hi ${firstName},`,
      'Forgot your password? Use the button below to choose a new one. The link works for 10 minutes.',
    ],
    button: { label: 'Reset Password', url },
    paragraphsAfter: [
      "If you didn't forget your password, please ignore this email!",
    ],
  });
