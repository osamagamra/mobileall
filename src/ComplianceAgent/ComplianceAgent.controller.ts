import { Body, Controller, Post, Get, Param, UseGuards, Logger } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ComplianceAgentService } from './ComplianceAgent.service';

@Controller('api/compliance-agent')
@UseGuards(AuthGuard('jwt'))
export class ComplianceAgentController {
  private readonly logger = new Logger(ComplianceAgentController.name);

  constructor(private readonly complianceAgentService: ComplianceAgentService) {}

  /**
   * Extrait le montant d'un fichier justificatif via OCR.
   * POST /api/compliance-agent/extract-amount
   * Body: { filename: string }
   */
  @Post('extract-amount')
  async extractAmount(@Body() body: { filename: string }) {
    this.logger.log(`[extract-amount] filename=${body.filename}`);
    return this.complianceAgentService.extractAmountFromFile(body.filename);
  }

  /**
   * Analyse la conformité d'une note de frais et sauvegarde le score.
   * POST /api/compliance-agent/analyze/:id
   */
  @Post('analyze/:id')
  async analyzeNoteFrais(@Param('id') id: string) {
    this.logger.log(`[analyze] Début analyse id=${id}`);
    try {
      const result = await this.complianceAgentService.analyzeById(id);
      this.logger.log(`[analyze] Terminé id=${id}, score=${result.score}`);
      return result;
    } catch (err: any) {
      this.logger.error(`[analyze] ERREUR id=${id}: ${err.message}`, err.stack);
      throw err;
    }
  }

  /**
   * Récupère le score de conformité déjà calculé d'une note de frais.
   * GET /api/compliance-agent/result/:id
   */
  @Get('result/:id')
  async getResult(@Param('id') id: string) {
    this.logger.log(`[result] id=${id}`);
    return this.complianceAgentService.analyzeById(id);
  }
}
