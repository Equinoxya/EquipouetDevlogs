import { createServer } from "node:http";
import { MAIL_PORT } from "./env";

export type Mail = { to: string; subject: string; html: string };

// Stands in for the Resend API: keeps the emails, or refuses them when `failing` is true.
export function startMailbox() {
  const box = { mails: [] as Mail[], failing: false, attempts: 0, close: () => server.close() };
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      box.attempts++;
      res.setHeader("content-type", "application/json");
      if (box.failing) {
        res.statusCode = 422;
        return res.end(JSON.stringify({ name: "validation_error", message: "mail is down", statusCode: 422 }));
      }
      const { to, subject, html } = JSON.parse(body);
      box.mails.push({ to: [to].flat()[0], subject, html });
      res.end(JSON.stringify({ id: "test" }));
    });
  }).listen(MAIL_PORT);
  return box;
}
