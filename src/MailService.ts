import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger();

  mailTransport() {
    const transport = nodemailer.createTransport({
      host: 'smtp.ionos.fr',
      port: 465,
      secure: true, // use TLS
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        // do not fail on invalid certs
        rejectUnauthorized: false,
      },
    });

    return transport;
  }

  async sendMail(mailObject: any) {
    const { from, recipients, subject, html, placeholderRepl } = mailObject;
    const transport = this.mailTransport();

    const options = {
      from, // name , address
      to: recipients, // [name , address ]
      subject,
      html,
    };

    try {
      const result = await transport.sendMail(options);
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(`SUCCESS SEND MAIL ===== > ${result}`);
      return result;
    } catch (error) {
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(`ERROR SEND MAIL ===== > ${error}`);
    }
  }
}
