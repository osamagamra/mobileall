import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { CompteResService } from '../compteResultat/compte-res.service';
import { SocketGateway } from '../socketIO/socket.gateway';

@Injectable()
export class DashCompResListener {
  private readonly logger = new Logger(DashCompResListener.name);

  // ── Dirty-flag state ────────────────────────────────────────────────────
  private readonly dirtyMonths = new Set<string>();
  private flushTimer: NodeJS.Timeout | null = null;
  private isProcessing = false;

  private static readonly DEBOUNCE_MS = 3000; // attend 3s sans nouveaux events

  constructor(
    private readonly compteResService: CompteResService,
    private readonly socketGateway: SocketGateway,
  ) {}

  // ── Réception de l'événement ────────────────────────────────────────────

  @OnEvent('dashboard.refresh', { async: true })
  handleDashboardRefresh(payload: { month: string }) {
    this.dirtyMonths.add(payload.month);
    this.scheduleFlush();
  }

  // ── Debounce ─────────────────────────────────────────────────────────────

  private scheduleFlush() {
    // Réinitialise le timer à chaque nouvel event (debounce)
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    this.flushTimer = setTimeout(() => this.flush(), DashCompResListener.DEBOUNCE_MS);
  }

  // ── Worker ───────────────────────────────────────────────────────────────

  private async flush() {
    this.flushTimer = null;

    if (this.isProcessing || this.dirtyMonths.size === 0) return;

    // Snapshot des mois à traiter + reset du flag
    const months = [...this.dirtyMonths];
    this.dirtyMonths.clear();
    this.isProcessing = true;

    this.logger.log(`Recalcul dashboard pour ${months.length} mois : ${months.join(', ')}`);

    try {
      // Tous les mois en parallèle
      await Promise.all(
        months.map((month) =>
          this.compteResService.AddCompResDash(month).catch((err) =>
            this.logger.error(`Echec recalcul ${month}: ${err.message}`),
          ),
        ),
      );

      // Une seule notification socket quand tout est prêt
      this.socketGateway.sendFromServerToClient('dashboardKPI', 'refetech');
      this.logger.log(`Dashboard mis à jour (${months.join(', ')})`);
    } finally {
      this.isProcessing = false;

      // Des nouveaux mois dirty sont arrivés pendant le calcul → relancer
      if (this.dirtyMonths.size > 0) {
        this.scheduleFlush();
      }
    }
  }
}
