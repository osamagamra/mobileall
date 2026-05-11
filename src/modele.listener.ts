import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ChatsService } from './chats/chats.service';
import { CompteResService } from './compteResultat/compte-res.service';
import { CooptationService } from './cooptation/cooptation.service';
import { CagnotteService } from './cagnotte/cagnotte.service';
import { InvoiceService } from './invoice/Invoice.service';
import { UserService } from './user/user.service';
import { BCService } from 'src/configuration/BC/BC.service';
import { CompanyInvoiceService } from './CompanyInvoice/CompanyInvoice.service';
import {
  shouldRunChangeStreamWatchers,
  shouldRunCronJobs,
  runtimeInstanceLabel,
} from './common/runtime/run-modes';
@Injectable()
export class ListenerOnModele implements OnModuleInit {
  private readonly logger = new Logger(ListenerOnModele.name);
  constructor(
    private readonly chatsService: ChatsService,
    private readonly compteResService: CompteResService,
    private readonly cooptationService: CooptationService,
    private readonly cagnotteService: CagnotteService,
    private readonly InvoiceService: InvoiceService,
    private readonly UserService: UserService,
    private readonly BCService: BCService,
    private readonly CompanyInvoiceService: CompanyInvoiceService,
  ) {}
  onModuleInit() {
    const label = runtimeInstanceLabel();
    const runWatchers = shouldRunChangeStreamWatchers();
    const runCrons = shouldRunCronJobs();

    this.logger.log(
      `Listener init (${label}) | watchers=${runWatchers} | crons=${runCrons}`,
    );

    if (runWatchers) {
      this.chatsService.startWatching();
      this.compteResService.startWatching();
      this.cooptationService.startWatching();
      this.cagnotteService.startWatching();
      this.InvoiceService.startWatching();
      this.UserService.startWatching();
    } else {
      this.logger.warn(
        `Skipping Mongo change stream watchers on this instance (${label}). Set RUN_WATCHERS=1 to force-enable.`,
      );
    }

    if (runCrons) {
      this.InvoiceService.startCroneInvoive();
      this.BCService.startCrone();
      this.cagnotteService.startCroneCagnotte();
      this.UserService.startCrone();
      this.UserService.startCroneIsOnline();
      this.UserService.startCroneCalculateScore();
      this.UserService.startCroneResetUseFlow();
      this.CompanyInvoiceService.startCrone();
      this.compteResService.startCroneDashCompRes();
    } else {
      this.logger.warn(
        `Skipping cron/background jobs on this instance (${label}). Set RUN_CRONS=1 to force-enable.`,
      );
    }
  }
}
