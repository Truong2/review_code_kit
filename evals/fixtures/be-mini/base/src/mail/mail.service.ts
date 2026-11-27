import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendWelcome(email: string): Promise<void> {
    this.logger.log(`queue welcome mail for user`);
    void email;
  }
}
