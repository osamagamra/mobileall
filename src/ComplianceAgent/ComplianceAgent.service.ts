import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as fs from 'fs';
import * as path from 'path';
import * as pdf from 'pdf-parse';
import * as Tesseract from 'tesseract.js';
import Poppler from 'node-poppler';
import * as crypto from 'crypto';
import Anthropic from '@anthropic-ai/sdk';
import {
  NoteFrais,
  NoteFraisDocument,
} from '../NoteFrais/NoteFrais.schema';

export interface ComplianceResult {
  score: number;
  declaredAmount: number;
  extractedAmount: number | null;
  difference: number | null;
  differencePercent: number | null;
  reason: string;
  details: string;
  documentType: string | null;
  isDuplicate: boolean;
  duplicateIds: string[];
  analyzedAt: string;
  fileHashDuplicate: boolean;
  fileHashDuplicateIds: string[];
  foreignCurrency: boolean;
  documentModified: boolean;
  vatDiscrepancy: boolean;
  vatDetails: string | null;
  monthlyCapExceeded: boolean;
  monthlyTotal: number | null;
  typeAmountExceeded: boolean;
  typeAmountDetails: string | null;
  weeklyRestaurantExceeded: boolean;
  weeklyRestaurantCount: number;
  penalties: string[];
}

// Mots-clés indiquant le montant total sur un justificatif
const TOTAL_KEYWORDS = [
  'TOTAL TTC',
  'TOTAL À PAYER',
  'TOTAL A PAYER',
  'MONTANT TTC',
  'MONTANT TOTAL',
  'MONTANT À PAYER',
  'MONTANT A PAYER',
  'NET À PAYER',
  'NET A PAYER',
  'AMOUNT DUE',
  'TOTAL DUE',
  'GRAND TOTAL',
  'NET TOTAL',
  'À RÉGLER',
  'A REGLER',
  'SOMME TOTALE',
  'TOTAL:',
  'TOTAL ',
];

// Mots-clés pour identifier le type de document justificatif
const DOC_TYPE_KEYWORDS: Record<string, string[]> = {
  facture: ['FACTURE', 'INVOICE', 'BILL'],
  reçu: ['REÇU', 'RECU', 'RECEIPT'],
  ticket: ['TICKET', 'CAISSE', 'TPE'],
  note_de_restaurant: ['RESTAURANT', 'BRASSERIE', 'CAFÉ', 'CAFE', 'BISTROT'],
};

// Mots-clés pour détecter le type de note de frais (labels exacts du paramétrage)
const EXPENSE_TYPE_KEYWORDS: Array<{ label: string; keywords: string[] }> = [
  {
    label: 'Restaurant',
    keywords: [
      'RESTAURANT', 'BRASSERIE', 'CAFÉ', 'CAFE', 'BISTROT', 'PIZZERIA',
      'PIZZA', 'SUSHI', 'BURGER', 'MCDONALDS', 'QUICK', 'KFC', 'SUBWAY',
      'REPAS', 'DEJEUNER', 'DÉJEUNER', 'DINER', 'DÎNER', 'SNACK', 'TRAITEUR',
    ],
  },
  {
    label: 'Titre de transport',
    keywords: [
      'SNCF', 'RATP', 'TRANSILIEN', 'TGV', 'TER', 'OUIGO', 'EUROSTAR',
      'AIR FRANCE', 'EASYJET', 'RYANAIR', 'VUELING', 'TRANSAVIA',
      'TAXI', 'UBER', 'BOLT', 'G7', 'CHAUFFEUR',
      'METRO', 'BUS', 'TRAM', 'TRAMWAY', 'NAVIGO', 'TICKET DE TRANSPORT',
      'BILLET', 'AUTOCAR', 'FLIXBUS', 'BLABLACAR',
    ],
  },
  {
    label: 'Indemnités kilométrique',
    keywords: [
      'KILOMETRIQUE', 'KILOMÉTRIQUE', 'INDEMNITE KM', 'INDEMNITÉ KM',
      'FRAIS KM', 'REMBOURSEMENT KM', 'DEPLACEMENT VEHICULE',
    ],
  },
  {
    label: 'Télephonie',
    keywords: [
      'ORANGE', 'SFR', 'BOUYGUES', 'FREE MOBILE', 'NUMÉRICABLE',
      'FORFAIT', 'MOBILE', 'TELEPHONE', 'TÉLÉPHONE', 'TELECOM',
      'FACTURE MOBILE', 'ABONNEMENT MOBILE', 'LIGNE MOBILE',
    ],
  },
  {
    label: 'Télétravail',
    keywords: [
      'INTERNET', 'BBOX', 'LIVEBOX', 'FREEBOX', 'FIBRE', 'ADSL',
      'TELETRAVAIL', 'TÉLÉTRAVAIL', 'DOMICILE', 'ABONNEMENT INTERNET',
      'BOX INTERNET', 'FREE', 'BOUYGUES TELECOM', 'SFR BOX',
    ],
  },
  {
    label: 'Matriel',
    keywords: [
      'MATERIEL', 'MATÉRIEL', 'INFORMATIQUE', 'ORDINATEUR', 'LAPTOP',
      'CLAVIER', 'SOURIS', 'ÉCRAN', 'ECRAN', 'CASQUE', 'WEBCAM',
      'AMAZON', 'FNAC', 'DARTY', 'LDLC', 'CDISCOUNT', 'BOULANGER',
      'APPLE', 'DELL', 'HP', 'LENOVO', 'LOGITECH', 'SAMSUNG',
    ],
  },
];

@Injectable()
export class ComplianceAgentService {
  private readonly logger = new Logger(ComplianceAgentService.name);
  private readonly anthropic: Anthropic | null;

  constructor(
    @InjectModel(NoteFrais.name)
    private noteFraisModel: Model<NoteFraisDocument>,
  ) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (apiKey) {
      this.anthropic = new Anthropic({ apiKey });
      this.logger.log('Claude API initialisé');
    } else {
      this.anthropic = null;
      this.logger.warn('ANTHROPIC_API_KEY non configurée — analyse IA désactivée');
    }
  }

  async analyzeById(noteFraisId: string): Promise<ComplianceResult> {
    this.logger.log(`[analyzeById] Début analyse pour id=${noteFraisId}`);

    let noteFrais: any;
    try {
      noteFrais = await this.noteFraisModel.findById(noteFraisId)
        .populate({ path: 'userId', select: 'profileData jobStatus type' })
        .exec();
    } catch (err: any) {
      this.logger.error(`[analyzeById] Erreur MongoDB findById: ${err.message}`);
      throw new NotFoundException(`Note de frais introuvable (ID invalide): ${noteFraisId}`);
    }

    if (!noteFrais) {
      this.logger.warn(`[analyzeById] Note de frais introuvable: ${noteFraisId}`);
      throw new NotFoundException(`Note de frais introuvable: ${noteFraisId}`);
    }

    this.logger.log(`[analyzeById] Note trouvée: amount=${noteFrais.amount}, file=${noteFrais.file}, userId=${noteFrais.userId}`);

    try {
    const uploadsDir = path.resolve(
      process.cwd(),
      process.env.UPLOAD_LOCATION || './src/uploads',
    );
    this.logger.log(`[analyzeById] uploadsDir=${uploadsDir}, cwd=${process.cwd()}, UPLOAD_LOCATION=${process.env.UPLOAD_LOCATION}`);

    // ── 1. Analyse OCR + montant (base score) + Claude IA si disponible
    const userProfile = noteFrais.userId?.profileData ?? {};
    const consultantContext = {
      name: userProfile?.header?.username || '',
      designation: userProfile?.header?.designation || '',
      role: userProfile?.role || '',
      jobStatus: noteFrais.userId?.jobStatus || '',
    };
    const result = await this.analyze(noteFrais.amount, noteFrais.file, noteFrais.type, consultantContext);
    this.logger.log(`[analyzeById] Analyse OCR terminée, score base=${result.score}`);
    const penalties: string[] = [];

    // ── 1b. Claude Vision est déjà intégré dans analyze() ci-dessus

    // ── 2. Hash fichier (doublon exact)
    let fileHash: string | null = null;
    let fileHashDuplicate = false;
    let fileHashDuplicateIds: string[] = [];

    if (noteFrais.file) {
      const filePath = path.join(uploadsDir, noteFrais.file);
      if (fs.existsSync(filePath)) {
        fileHash = this.computeFileHash(filePath);
        const hashCheck = await this.checkFileHashDuplicate(noteFraisId, fileHash);
        fileHashDuplicate = hashCheck.isDuplicate;
        fileHashDuplicateIds = hashCheck.duplicateIds;
        if (fileHashDuplicate) {
          result.score = Math.max(0, result.score - 40);
          penalties.push('Fichier identique déjà soumis (même document physique)');
        }
      }
    }

    // ── 3. Doublon classique (même user + mois + montant)
    const { isDuplicate, duplicateIds } = await this.checkDuplicate(
      noteFraisId,
      noteFrais.userId?.toString(),
      noteFrais.month,
      noteFrais.amount,
    );
    result.isDuplicate = isDuplicate;
    result.duplicateIds = duplicateIds;
    if (isDuplicate) {
      result.score = Math.max(0, result.score - 30);
      penalties.push('Doublon détecté (même montant, même mois)');
    }

    // ── 4. Devise étrangère non convertie
    let foreignCurrency = false;
    if (noteFrais.file) {
      const filePath = path.join(uploadsDir, noteFrais.file);
      if (fs.existsSync(filePath)) {
        try {
          const fileExt = path.extname(noteFrais.file).toLowerCase();
          const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileExt);
          const isPdf = fileExt === '.pdf';
          if (isImage || isPdf) {
            const text = isImage
              ? await this.extractTextFromImage(filePath)
              : await this.extractTextFromPdf(filePath, uploadsDir);
            foreignCurrency = this.detectForeignCurrency(text);
            if (foreignCurrency) {
              result.score = Math.max(0, result.score - 15);
              penalties.push('Devise étrangère détectée (montant non converti en €)');
            }
          }
        } catch { /* ignore */ }
      }
    }

    // ── 5. Document PDF modifié après création
    let documentModified = false;
    if (noteFrais.file) {
      const filePath = path.join(uploadsDir, noteFrais.file);
      if (fs.existsSync(filePath) && path.extname(noteFrais.file).toLowerCase() === '.pdf') {
        try {
          documentModified = await this.checkDocumentModified(filePath);
          if (documentModified) {
            result.score = Math.max(0, result.score - 25);
            penalties.push('Document PDF modifié après sa création');
          }
        } catch { /* ignore */ }
      }
    }

    // ── 6. Écart de TVA
    let vatDiscrepancy = false;
    let vatDetails: string | null = null;
    if (noteFrais.file) {
      const filePath = path.join(uploadsDir, noteFrais.file);
      if (fs.existsSync(filePath)) {
        try {
          const fileExt = path.extname(noteFrais.file).toLowerCase();
          const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileExt);
          const isPdf = fileExt === '.pdf';
          if (isImage || isPdf) {
            const text = isImage
              ? await this.extractTextFromImage(filePath)
              : await this.extractTextFromPdf(filePath, uploadsDir);
            const vatCheck = this.checkVatDiscrepancy(text);
            vatDiscrepancy = vatCheck.hasDiscrepancy;
            vatDetails = vatCheck.details;
            if (vatDiscrepancy) {
              result.score = Math.max(0, result.score - 20);
              penalties.push(`Écart de TVA détecté: ${vatDetails}`);
            }
          }
        } catch { /* ignore */ }
      }
    }

    // ── 7. Plafond mensuel > 2500€/consultant
    let monthlyCapExceeded = false;
    let monthlyTotal: number | null = null;
    if (noteFrais.userId && noteFrais.month) {
      const monthlyCheck = await this.checkMonthlyCap(
        noteFraisId,
        noteFrais.userId.toString(),
        noteFrais.month,
        noteFrais.amount,
      );
      monthlyCapExceeded = monthlyCheck.exceeded;
      monthlyTotal = monthlyCheck.total;
      if (monthlyCapExceeded) {
        result.score = Math.max(0, result.score - 20);
        penalties.push(`Plafond mensuel dépassé: ${monthlyTotal?.toFixed(2)}€ > 2500€`);
      }
    }

    // ── 8. Plafonds par type
    let typeAmountExceeded = false;
    let typeAmountDetails: string | null = null;
    const typeCheck = this.checkTypeAmountLimit(noteFrais.type, noteFrais.amount);
    typeAmountExceeded = typeCheck.exceeded;
    typeAmountDetails = typeCheck.details;
    if (typeAmountExceeded) {
      result.score = Math.max(0, result.score - 20);
      penalties.push(typeAmountDetails!);
    }

    // ── 9. > 3 repas restaurant / semaine
    let weeklyRestaurantExceeded = false;
    let weeklyRestaurantCount = 0;
    const restaurantTypes = ['Restaurant', 'restaurant'];
    if (restaurantTypes.includes(noteFrais.type) && noteFrais.reqDate) {
      const weeklyCheck = await this.checkWeeklyRestaurantCount(
        noteFraisId,
        noteFrais.userId?.toString(),
        noteFrais.reqDate,
      );
      weeklyRestaurantExceeded = weeklyCheck.exceeded;
      weeklyRestaurantCount = weeklyCheck.count;
      if (weeklyRestaurantExceeded) {
        result.score = Math.max(0, result.score - 20);
        penalties.push(`Plus de 3 repas restaurant cette semaine (${weeklyRestaurantCount} repas)`);
      }
    }

    // ── Enrichissement du résultat
    result.fileHashDuplicate = fileHashDuplicate;
    result.fileHashDuplicateIds = fileHashDuplicateIds;
    result.foreignCurrency = foreignCurrency;
    result.documentModified = documentModified;
    result.vatDiscrepancy = vatDiscrepancy;
    result.vatDetails = vatDetails;
    result.monthlyCapExceeded = monthlyCapExceeded;
    result.monthlyTotal = monthlyTotal;
    result.typeAmountExceeded = typeAmountExceeded;
    result.typeAmountDetails = typeAmountDetails;
    result.weeklyRestaurantExceeded = weeklyRestaurantExceeded;
    result.weeklyRestaurantCount = weeklyRestaurantCount;
    result.penalties = penalties;

    if (penalties.length > 0) {
      result.reason = penalties[0];
      result.details = `${result.details} | Anomalies: ${penalties.join(' | ')}`;
    }

    // ── Sauvegarde
    await this.noteFraisModel.findByIdAndUpdate(noteFraisId, {
      $set: {
        complianceScore: result.score,
        complianceDetails: result,
        ...(fileHash ? { fileHash } : {}),
      },
    });

    this.logger.log(`[analyzeById] Analyse terminée avec succès, score final=${result.score}`);
    return result;

    } catch (err: any) {
      this.logger.error(`[analyzeById] ERREUR INATTENDUE pour id=${noteFraisId}: ${err.message}`, err.stack);
      // Retourner un résultat d'erreur au lieu de crasher en 500
      return {
        score: 0,
        declaredAmount: noteFrais?.amount ?? 0,
        extractedAmount: null,
        difference: null,
        differencePercent: null,
        reason: `Erreur interne: ${err.message}`,
        details: `Une erreur est survenue lors de l'analyse. ${err.message}`,
        documentType: null,
        isDuplicate: false,
        duplicateIds: [],
        analyzedAt: new Date().toISOString(),
        fileHashDuplicate: false,
        fileHashDuplicateIds: [],
        foreignCurrency: false,
        documentModified: false,
        vatDiscrepancy: false,
        vatDetails: null,
        monthlyCapExceeded: false,
        monthlyTotal: null,
        typeAmountExceeded: false,
        typeAmountDetails: null,
        weeklyRestaurantExceeded: false,
        weeklyRestaurantCount: 0,
        penalties: [`Erreur interne: ${err.message}`],
      };
    }
  }

  private async checkDuplicate(
    currentId: string,
    userId: string,
    month: string,
    amount: number,
  ): Promise<{ isDuplicate: boolean; duplicateIds: string[] }> {
    const duplicates = await this.noteFraisModel
      .find({
        _id: { $ne: currentId },
        userId,
        month,
        amount,
      })
      .select('_id')
      .lean()
      .exec();

    return {
      isDuplicate: duplicates.length > 0,
      duplicateIds: duplicates.map((d: any) => d._id.toString()),
    };
  }

  async extractAmountFromFile(filename: string): Promise<{ extractedAmount: number | null; detectedType: string | null }> {
    if (!filename) return { extractedAmount: null, detectedType: null };

    const uploadsDir = path.resolve(
      process.cwd(),
      process.env.UPLOAD_LOCATION || './src/uploads',
    );
    const filePath = path.join(uploadsDir, filename);

    this.logger.log(`[extractAmountFromFile] filePath=${filePath}, existe=${fs.existsSync(filePath)}`);
    if (!fs.existsSync(filePath)) {
      this.logger.warn(`[extractAmountFromFile] Fichier introuvable: ${filePath}`);
      return { extractedAmount: null, detectedType: null };
    }

    const fileExt = path.extname(filename).toLowerCase();
    const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileExt);
    const isPdf = fileExt === '.pdf';
    this.logger.log(`[extractAmountFromFile] ext=${fileExt}, isImage=${isImage}, isPdf=${isPdf}, anthropic=${!!this.anthropic}`);

    if (!isImage && !isPdf) return { extractedAmount: null, detectedType: null };

    // ── Priorité 1 : Claude API
    if (this.anthropic) {
      try {
        // Images : Claude Vision directement
        if (isImage) {
          const result = await this.extractWithClaudeVision(filePath);
          if (result.extractedAmount !== null || result.detectedType !== null) {
            return result;
          }
        }
        // PDFs : extraire texte natif puis Claude texte
        if (isPdf) {
          const dataBuffer = fs.readFileSync(filePath);
          const parsed = await pdf(dataBuffer);
          const pdfText = parsed.text?.trim() || '';
          if (pdfText.length > 20) {
            this.logger.log(`[extractAmountFromFile] PDF texte → Claude (${pdfText.length} chars)`);
            const response = await this.anthropic.messages.create({
              model: 'claude-haiku-4-5-20251001',
              max_tokens: 200,
              messages: [{ role: 'user', content: `Analyse ce texte de justificatif. Retourne UNIQUEMENT un JSON :
{"extractedAmount": <montant TTC ou null>, "detectedType": <"Restaurant"|"Titre de transport"|"Indemnités kilométrique"|"Télephonie"|"Télétravail"|"Matriel"|"Autre">}

Texte:
"""
${pdfText.substring(0, 3000)}
"""` }],
            });
            const text = response.content[0]?.type === 'text' ? response.content[0].text : '';
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const r = JSON.parse(jsonMatch[0]);
              this.logger.log(`[extractAmountFromFile] Claude: montant=${r.extractedAmount}, type=${r.detectedType}`);
              if (r.extractedAmount !== null || r.detectedType !== null) {
                return { extractedAmount: r.extractedAmount ?? null, detectedType: r.detectedType ?? null };
              }
            }
          }
        }
      } catch (err: any) {
        this.logger.warn(`[extractAmountFromFile] Claude échoué: ${err.message}`);
      }
    }

    // ── Fallback : Tesseract OCR classique
    try {
      const text = isImage
        ? await this.extractTextFromImage(filePath)
        : await this.extractTextFromPdf(filePath, uploadsDir);

      return {
        extractedAmount: this.extractTotalAmount(text),
        detectedType: this.detectExpenseType(text),
      };
    } catch {
      return { extractedAmount: null, detectedType: null };
    }
  }

  /**
   * Convertit un PDF en image PNG ou retourne le chemin de l'image directe
   */
  private async getImagePath(filePath: string, fileExt: string, uploadsDir: string): Promise<string | null> {
    const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileExt);
    if (isImage) return filePath;

    // PDF → PNG via Poppler
    const uniqueId = Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    const outputBase = path.join(uploadsDir, `claude_extract_${uniqueId}`);
    const outputPng = `${outputBase}-1.png`;

    try {
      const isLinux = process.platform === 'linux';
      const poppler = isLinux ? new Poppler('/usr/bin') : new Poppler();

      await poppler.pdfToCairo(filePath, outputBase, {
        firstPageToConvert: 1,
        lastPageToConvert: 1,
        pngFile: true,
        resolutionXYAxis: 200, // 200 DPI suffisant pour Claude Vision
      });

      if (fs.existsSync(outputPng)) return outputPng;
    } catch (err: any) {
      this.logger.warn(`[getImagePath] Poppler échoué: ${err.message}`);
    }
    return null;
  }

  /**
   * Prépare le base64 + mediaType d'une image
   */
  private readImageAsBase64(imagePath: string): { base64: string; mediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif' } {
    const imageBuffer = fs.readFileSync(imagePath);
    const ext = path.extname(imagePath).toLowerCase();
    const mediaType = ext === '.png' ? 'image/png'
      : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg'
      : ext === '.webp' ? 'image/webp'
      : 'image/png';
    return { base64: imageBuffer.toString('base64'), mediaType };
  }

  /**
   * Extraction rapide montant + type via Claude Vision (pour le dépôt de NDF)
   */
  private async extractWithClaudeVision(imagePath: string): Promise<{ extractedAmount: number | null; detectedType: string | null }> {
    const { base64, mediaType } = this.readImageAsBase64(imagePath);
    this.logger.log(`[Claude Vision Extract] image ${path.basename(imagePath)}`);

    const response = await this.anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 200,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: `Analyse ce justificatif. Retourne UNIQUEMENT un JSON :
{"extractedAmount": <montant TTC ou null>, "detectedType": <"Restaurant"|"Titre de transport"|"Indemnités kilométrique"|"Télephonie"|"Télétravail"|"Matriel"|"Autre">}` },
        ],
      }],
    });

    const text = response.content[0]?.type === 'text' ? response.content[0].text : '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { extractedAmount: null, detectedType: null };
    const parsed = JSON.parse(jsonMatch[0]);
    this.logger.log(`[Claude Vision Extract] Montant: ${parsed.extractedAmount}€, Type: ${parsed.detectedType}`);
    return { extractedAmount: parsed.extractedAmount ?? null, detectedType: parsed.detectedType ?? null };
  }

  /**
   * Analyse complète via Claude Vision (montant + anomalies + score)
   */
  private async fullAnalyzeWithClaudeVision(
    imagePath: string,
    declaredAmount: number,
    declaredType: string,
    analyzedAt: string,
    consultantContext: any = {},
  ): Promise<ComplianceResult | null> {
    const { base64, mediaType } = this.readImageAsBase64(imagePath);
    this.logger.log(`[Claude Vision Full] Analyse complète image ${path.basename(imagePath)}`);

    const response = await this.anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: `Tu es un expert-comptable. Analyse ce justificatif de note de frais.

Contexte du consultant :
- Nom : ${consultantContext.name || 'non spécifié'}
- Poste/Désignation : ${consultantContext.designation || 'non spécifié'}
- Statut : ${consultantContext.jobStatus || 'non spécifié'}

Montant déclaré par le consultant : ${declaredAmount}€
Type déclaré : ${declaredType || 'non spécifié'}

Retourne UNIQUEMENT un JSON strict :
{
  "extractedAmount": <nombre — montant TTC total à payer, ou null si introuvable>,
  "documentType": <"facture"|"reçu"|"ticket"|"note_de_restaurant"|"autre">,
  "detectedType": <"Restaurant"|"Titre de transport"|"Indemnités kilométrique"|"Télephonie"|"Télétravail"|"Matriel"|"Autre">,
  "score": <0-100 — score de conformité global>,
  "reason": <string — raison principale du score>,
  "anomalies": [<liste de strings décrivant chaque anomalie détectée>],
  "foreignCurrency": <boolean — devise étrangère détectée (pas en euros)>,
  "vatDiscrepancy": <boolean — incohérence de TVA (HT + TVA ≠ TTC)>,
  "vatDetails": <string ou null — détails de l'écart TVA si détecté>,
  "documentModified": <boolean — document qui semble modifié/falsifié>,
  "summary": <string — résumé en 1 phrase>
}

Règles de scoring :
- 100 : montant conforme (<1% écart), document lisible, pas d'anomalie
- 85 : écart mineur (<5%) ou anomalie mineure
- 65 : écart modéré (<10%)
- 40 : écart important (<20%) ou anomalie grave
- 10 : écart critique (>20%) ou document suspect
- Pénalités : devise étrangère -15, TVA incohérente -20, document modifié -25

Anomalies à vérifier :
- Écart entre montant déclaré (${declaredAmount}€) et montant extrait
- Devise étrangère (pas en €)
- TVA incohérente (HT + TVA ≠ TTC)
- Document modifié ou falsifié
- Informations manquantes (date, prestataire, SIRET)
- Type de dépense incohérent avec le document
- Montant anormalement élevé pour le type
- Dépense incohérente avec le poste du consultant (ex: un ingénieur IT qui achète du mobilier, un consultant qui achète des fournitures de bureau non liées à sa mission)` },
        ],
      }],
    });

    const text = response.content[0]?.type === 'text' ? response.content[0].text : '';
    this.logger.log(`[Claude Vision Full] Réponse: ${text.substring(0, 200)}`);

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      this.logger.warn('[Claude Vision Full] Pas de JSON dans la réponse');
      return null;
    }

    const r = JSON.parse(jsonMatch[0]);
    const extractedAmount = r.extractedAmount ?? null;
    const difference = extractedAmount !== null ? Math.abs(declaredAmount - extractedAmount) : null;
    const differencePercent = extractedAmount !== null && extractedAmount > 0
      ? (difference / extractedAmount) * 100 : null;

    return {
      score: r.score ?? 0,
      declaredAmount,
      extractedAmount,
      difference: difference !== null ? parseFloat(difference.toFixed(2)) : null,
      differencePercent: differencePercent !== null ? parseFloat(differencePercent.toFixed(2)) : null,
      reason: r.reason ?? 'Analyse IA',
      details: `[IA] ${r.summary ?? ''} | Type: ${r.documentType ?? 'inconnu'}`,
      documentType: r.documentType ?? null,
      isDuplicate: false,
      duplicateIds: [],
      analyzedAt,
      fileHashDuplicate: false,
      fileHashDuplicateIds: [],
      foreignCurrency: r.foreignCurrency ?? false,
      documentModified: r.documentModified ?? false,
      vatDiscrepancy: r.vatDiscrepancy ?? false,
      vatDetails: r.vatDetails ?? null,
      monthlyCapExceeded: false,
      monthlyTotal: null,
      typeAmountExceeded: false,
      typeAmountDetails: null,
      weeklyRestaurantExceeded: false,
      weeklyRestaurantCount: 0,
      penalties: (r.anomalies || []).map((a: string) => `[IA] ${a}`),
    };
  }

  /**
   * Analyse complète via Claude avec texte extrait du PDF (pas besoin de Poppler)
   */
  private async fullAnalyzeWithClaudeText(
    pdfText: string,
    declaredAmount: number,
    declaredType: string,
    analyzedAt: string,
    consultantContext: any = {},
  ): Promise<ComplianceResult | null> {
    this.logger.log(`[Claude Text Full] Analyse texte (${pdfText.length} chars)`);

    const prompt = `Tu es un expert-comptable. Analyse ce texte extrait d'un justificatif de note de frais.

Contexte du consultant :
- Nom : ${consultantContext.name || 'non spécifié'}
- Poste/Désignation : ${consultantContext.designation || 'non spécifié'}
- Statut : ${consultantContext.jobStatus || 'non spécifié'}

Texte du justificatif :
"""
${pdfText.substring(0, 4000)}
"""

Montant déclaré par le consultant : ${declaredAmount}€
Type déclaré : ${declaredType || 'non spécifié'}

Retourne UNIQUEMENT un JSON strict :
{
  "extractedAmount": <nombre — montant TTC total à payer, ou null si introuvable>,
  "documentType": <"facture"|"reçu"|"ticket"|"note_de_restaurant"|"autre">,
  "detectedType": <"Restaurant"|"Titre de transport"|"Indemnités kilométrique"|"Télephonie"|"Télétravail"|"Matriel"|"Autre">,
  "score": <0-100 — score de conformité global>,
  "reason": <string — raison principale du score>,
  "anomalies": [<liste de strings décrivant chaque anomalie détectée>],
  "foreignCurrency": <boolean — devise étrangère détectée (pas en euros)>,
  "vatDiscrepancy": <boolean — incohérence de TVA (HT + TVA ≠ TTC)>,
  "vatDetails": <string ou null — détails de l'écart TVA si détecté>,
  "documentModified": <boolean — false pour du texte>,
  "summary": <string — résumé en 1 phrase>
}

Règles de scoring :
- 100 : montant conforme (<1% écart), document lisible, pas d'anomalie
- 85 : écart mineur (<5%) ou anomalie mineure
- 65 : écart modéré (<10%)
- 40 : écart important (<20%) ou anomalie grave
- 10 : écart critique (>20%) ou document suspect
- Pénalités : devise étrangère -15, TVA incohérente -20

Anomalies à vérifier :
- Écart entre montant déclaré (${declaredAmount}€) et montant extrait
- Devise étrangère (pas en €)
- TVA incohérente (HT + TVA ≠ TTC)
- Informations manquantes (date, prestataire, SIRET)
- Type de dépense incohérent avec le document
- Montant anormalement élevé pour le type
- Dépense incohérente avec le poste du consultant (ex: un ingénieur IT qui achète du mobilier, un consultant qui achète des fournitures de bureau non liées à sa mission)`;

    const response = await this.anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0]?.type === 'text' ? response.content[0].text : '';
    this.logger.log(`[Claude Text Full] Réponse: ${text.substring(0, 200)}`);

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      this.logger.warn('[Claude Text Full] Pas de JSON dans la réponse');
      return null;
    }

    const r = JSON.parse(jsonMatch[0]);
    const extractedAmount = r.extractedAmount ?? null;
    const difference = extractedAmount !== null ? Math.abs(declaredAmount - extractedAmount) : null;
    const differencePercent = extractedAmount !== null && extractedAmount > 0
      ? (difference / extractedAmount) * 100 : null;

    return {
      score: r.score ?? 0,
      declaredAmount,
      extractedAmount,
      difference: difference !== null ? parseFloat(difference.toFixed(2)) : null,
      differencePercent: differencePercent !== null ? parseFloat(differencePercent.toFixed(2)) : null,
      reason: r.reason ?? 'Analyse IA',
      details: `[IA] ${r.summary ?? ''} | Type: ${r.documentType ?? 'inconnu'}`,
      documentType: r.documentType ?? null,
      isDuplicate: false,
      duplicateIds: [],
      analyzedAt,
      fileHashDuplicate: false,
      fileHashDuplicateIds: [],
      foreignCurrency: r.foreignCurrency ?? false,
      documentModified: false,
      vatDiscrepancy: r.vatDiscrepancy ?? false,
      vatDetails: r.vatDetails ?? null,
      monthlyCapExceeded: false,
      monthlyTotal: null,
      typeAmountExceeded: false,
      typeAmountDetails: null,
      weeklyRestaurantExceeded: false,
      weeklyRestaurantCount: 0,
      penalties: (r.anomalies || []).map((a: string) => `[IA] ${a}`),
    };
  }

  async analyze(declaredAmount: number, filename: string, declaredType = '', consultantContext: any = {}): Promise<ComplianceResult> {
    const analyzedAt = new Date().toISOString();

    if (!filename) {
      return this.buildNoFileResult(declaredAmount, analyzedAt);
    }

    const uploadsDir = path.resolve(
      process.cwd(),
      process.env.UPLOAD_LOCATION || './src/uploads',
    );
    const filePath = path.join(uploadsDir, filename);
    this.logger.log(`[analyze] filename=${filename}, filePath=${filePath}, existe=${fs.existsSync(filePath)}`);

    if (!fs.existsSync(filePath)) {
      this.logger.warn(`[analyze] Fichier introuvable: ${filePath}`);
      return {
        score: 0,
        declaredAmount,
        extractedAmount: null,
        difference: null,
        differencePercent: null,
        reason: 'Fichier introuvable',
        details: `Le fichier justificatif est introuvable sur le serveur. Chemin: ${filePath}`,
        documentType: null,
        isDuplicate: false,
        duplicateIds: [],
        analyzedAt,
        fileHashDuplicate: false,
        fileHashDuplicateIds: [],
        foreignCurrency: false,
        documentModified: false,
        vatDiscrepancy: false,
        vatDetails: null,
        monthlyCapExceeded: false,
        monthlyTotal: null,
        typeAmountExceeded: false,
        typeAmountDetails: null,
        weeklyRestaurantExceeded: false,
        weeklyRestaurantCount: 0,
        penalties: [],
      };
    }

    const fileExt = path.extname(filename).toLowerCase();
    const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileExt);
    const isPdf = fileExt === '.pdf';

    if (!isImage && !isPdf) {
      return {
        score: 0,
        declaredAmount,
        extractedAmount: null,
        difference: null,
        differencePercent: null,
        reason: 'Format non supporté',
        details: `Le format ${fileExt} ne peut pas être analysé (formats supportés: PDF, JPG, PNG).`,
        documentType: null,
        isDuplicate: false,
        duplicateIds: [],
        analyzedAt,
        fileHashDuplicate: false,
        fileHashDuplicateIds: [],
        foreignCurrency: false,
        documentModified: false,
        vatDiscrepancy: false,
        vatDetails: null,
        monthlyCapExceeded: false,
        monthlyTotal: null,
        typeAmountExceeded: false,
        typeAmountDetails: null,
        weeklyRestaurantExceeded: false,
        weeklyRestaurantCount: 0,
        penalties: [],
      };
    }

    // ── Priorité 1 : Claude API (analyse complète)
    if (this.anthropic) {
      try {
        // Pour les images : essayer Claude Vision (base64)
        if (isImage) {
          this.logger.log('[analyze] Image → Claude Vision');
          const fullResult = await this.fullAnalyzeWithClaudeVision(filePath, declaredAmount, declaredType, analyzedAt, consultantContext);
          if (fullResult) {
            this.logger.log(`[analyze] Claude Vision OK, score=${fullResult.score}`);
            return fullResult;
          }
        }

        // Pour les PDFs : extraire le texte natif puis envoyer à Claude en texte
        if (isPdf) {
          const dataBuffer = fs.readFileSync(filePath);
          const parsed = await pdf(dataBuffer);
          const pdfText = parsed.text?.trim() || '';
          this.logger.log(`[analyze] PDF texte natif: ${pdfText.length} chars`);

          if (pdfText.length > 20) {
            this.logger.log('[analyze] PDF → Claude texte (analyse complète)');
            const fullResult = await this.fullAnalyzeWithClaudeText(pdfText, declaredAmount, declaredType, analyzedAt, consultantContext);
            if (fullResult) {
              this.logger.log(`[analyze] Claude texte OK, score=${fullResult.score}, montant=${fullResult.extractedAmount}€`);
              return fullResult;
            }
          } else {
            // PDF scanné → essayer conversion image si Poppler dispo
            const imagePath = await this.getImagePath(filePath, fileExt, uploadsDir);
            if (imagePath && imagePath !== filePath) {
              this.logger.log('[analyze] PDF scanné → Claude Vision');
              const fullResult = await this.fullAnalyzeWithClaudeVision(imagePath, declaredAmount, declaredType, analyzedAt);
              try { fs.unlinkSync(imagePath); } catch { /* ignore */ }
              if (fullResult) {
                this.logger.log(`[analyze] Claude Vision OK, score=${fullResult.score}`);
                return fullResult;
              }
            }
          }
        }
      } catch (err: any) {
        this.logger.warn(`[analyze] Claude échoué, fallback Tesseract: ${err.message}`);
      }
    }

    // ── Fallback : Tesseract OCR classique
    let text = '';
    try {
      text = isImage
        ? await this.extractTextFromImage(filePath)
        : await this.extractTextFromPdf(filePath, uploadsDir);
    } catch (err: any) {
      this.logger.error(`Erreur extraction texte: ${err.message}`, err.stack);
      return {
        score: 0,
        declaredAmount,
        extractedAmount: null,
        difference: null,
        differencePercent: null,
        reason: 'Erreur lecture document',
        details: err.message,
        documentType: null,
        isDuplicate: false,
        duplicateIds: [],
        analyzedAt,
        fileHashDuplicate: false,
        fileHashDuplicateIds: [],
        foreignCurrency: false,
        documentModified: false,
        vatDiscrepancy: false,
        vatDetails: null,
        monthlyCapExceeded: false,
        monthlyTotal: null,
        typeAmountExceeded: false,
        typeAmountDetails: null,
        weeklyRestaurantExceeded: false,
        weeklyRestaurantCount: 0,
        penalties: [],
      };
    }

    if (!text || text.trim().length < 5) {
      return {
        score: 10,
        declaredAmount,
        extractedAmount: null,
        difference: null,
        differencePercent: null,
        reason: 'Document illisible',
        details: 'Impossible d\'extraire du texte du document.',
        documentType: null,
        isDuplicate: false,
        duplicateIds: [],
        analyzedAt,
        fileHashDuplicate: false,
        fileHashDuplicateIds: [],
        foreignCurrency: false,
        documentModified: false,
        vatDiscrepancy: false,
        vatDetails: null,
        monthlyCapExceeded: false,
        monthlyTotal: null,
        typeAmountExceeded: false,
        typeAmountDetails: null,
        weeklyRestaurantExceeded: false,
        weeklyRestaurantCount: 0,
        penalties: [],
      };
    }

    const documentType = this.detectDocumentType(text);
    const extractedAmount = this.extractTotalAmount(text);

    return this.buildScoreResult(declaredAmount, extractedAmount, documentType, analyzedAt);
  }

  // ─── Extraction texte ───────────────────────────────────────────────────────

  private async ocrRecognize(filePath: string): Promise<string> {
    // Essayer fra+eng d'abord, puis eng seul, puis fra seul en fallback
    const langOptions = ['fra+eng', 'eng', 'fra'];
    for (const lang of langOptions) {
      try {
        this.logger.log(`[OCR] Tesseract recognize avec lang="${lang}" sur ${filePath}`);
        const { data } = await Tesseract.recognize(filePath, lang);
        const textLen = data.text?.trim()?.length ?? 0;
        this.logger.log(`[OCR] lang="${lang}" → ${textLen} caractères extraits`);
        if (textLen > 5) {
          this.logger.log(`[OCR] Extrait (100 premiers chars): "${data.text.substring(0, 100)}"`);
          return data.text;
        }
      } catch (err: any) {
        this.logger.warn(`[OCR] Tesseract échoué avec lang="${lang}": ${err.message}`);
      }
    }
    this.logger.warn(`[OCR] Toutes les langues ont échoué pour ${filePath}`);
    return '';
  }

  private async extractTextFromImage(filePath: string): Promise<string> {
    this.logger.log(`[extractTextFromImage] fichier=${filePath}, existe=${fs.existsSync(filePath)}`);
    if (!fs.existsSync(filePath)) {
      this.logger.warn(`[extractTextFromImage] Fichier introuvable: ${filePath}`);
      return '';
    }
    const fileSize = fs.statSync(filePath).size;
    this.logger.log(`[extractTextFromImage] taille=${fileSize} octets`);
    return this.ocrRecognize(filePath);
  }

  private async extractTextFromPdf(filePath: string, uploadsDir: string): Promise<string> {
    this.logger.log(`[extractTextFromPdf] fichier=${filePath}, existe=${fs.existsSync(filePath)}`);
    const dataBuffer = fs.readFileSync(filePath);
    this.logger.log(`[extractTextFromPdf] buffer size=${dataBuffer.length} octets`);
    const parsed = await pdf(dataBuffer);
    let text = parsed.text;
    this.logger.log(`[extractTextFromPdf] pdf-parse texte natif: ${text.trim().length} caractères`);

    // PDF scanné (pas de texte extractible) → OCR via Poppler + Tesseract
    if (text.trim().length < 20) {
      this.logger.log('[extractTextFromPdf] PDF sans texte natif — conversion en image pour OCR');
      // Utiliser un nom unique pour éviter les conflits entre requêtes parallèles
      const uniqueId = Date.now() + '_' + Math.random().toString(36).substring(2, 8);
      const outputBase = path.join(uploadsDir, `compliance_tmp_${uniqueId}`);
      const outputPng = `${outputBase}-1.png`;

      try {
        // Sur Linux, toujours passer /usr/bin car l'auto-detect ne fonctionne pas sous PM2
        const isLinux = process.platform === 'linux';
        const popplerBinPath = isLinux ? '/usr/bin' : undefined;
        this.logger.log(`[extractTextFromPdf] platform=${process.platform}, Poppler binPath=${popplerBinPath ?? 'auto-detect'}`);
        const poppler = popplerBinPath ? new Poppler(popplerBinPath) : new Poppler();

        await poppler.pdfToCairo(filePath, outputBase, {
          firstPageToConvert: 1,
          lastPageToConvert: 1,
          pngFile: true,
          resolutionXYAxis: 300, // 300 DPI pour meilleure qualité OCR
        });

        this.logger.log(`[extractTextFromPdf] PNG généré: ${outputPng}, existe=${fs.existsSync(outputPng)}`);
        if (fs.existsSync(outputPng)) {
          const pngSize = fs.statSync(outputPng).size;
          this.logger.log(`[extractTextFromPdf] PNG taille=${pngSize} octets`);
          text = await this.ocrRecognize(outputPng);

          // Nettoyage du fichier temporaire
          try { await fs.promises.unlink(outputPng); } catch { /* ignore */ }
        } else {
          this.logger.warn(`[extractTextFromPdf] PNG non généré par Poppler: ${outputPng}`);
        }
      } catch (err: any) {
        this.logger.error(`[extractTextFromPdf] OCR PDF échoué: ${err.message}`, err.stack);
        // Nettoyage en cas d'erreur
        try { if (fs.existsSync(outputPng)) await fs.promises.unlink(outputPng); } catch { /* ignore */ }
      }
    } else {
      this.logger.log(`[extractTextFromPdf] Texte natif OK (${text.trim().length} chars): "${text.substring(0, 100)}"`);
    }

    return text;
  }

  // ─── Extraction du montant total ────────────────────────────────────────────

  private normalizeText(text: string): string {
    return text
      .toUpperCase()
      .replace(/(\d)\s{1,4}(\d)/g, '$1$2'); // recoller chiffres fragmentés par colonnes PDF
  }

  private extractTotalAmount(text: string): number | null {
    const upperText = this.normalizeText(text);
    const lines = upperText.split('\n');

    // Lignes à exclure : contiennent explicitement un montant HT (hors taxe)
    const isHtLine = (line: string) =>
      /\bHT\b/.test(line) && !line.includes('TTC');

    // 1. Priorité absolue : chercher par keyword dans tout le document
    //    On itère d'abord par keyword (priorité) puis par ligne
    //    pour garantir que 'TOTAL TTC' est trouvé avant 'TOTAL '
    for (const keyword of TOTAL_KEYWORDS) {
      for (const line of lines) {
        if (isHtLine(line)) continue; // ignorer les lignes HT
        if (line.includes(keyword)) {
          const amount = this.findAmountInLine(line);
          if (amount !== null) return amount;
        }
      }
    }

    // 2. Chercher dans les 2 lignes suivant un mot-clé "total"
    for (const keyword of TOTAL_KEYWORDS) {
      for (let i = 0; i < lines.length; i++) {
        if (isHtLine(lines[i])) continue;
        if (lines[i].includes(keyword)) {
          for (let j = i + 1; j <= i + 2 && j < lines.length; j++) {
            if (isHtLine(lines[j])) continue;
            const amount = this.findAmountInLine(lines[j]);
            if (amount !== null) return amount;
          }
        }
      }
    }

    // 3. Fallback : prendre le montant le plus grand du document
    const allAmounts = this.extractAllAmounts(text);
    if (allAmounts.length === 0) return null;
    return Math.max(...allAmounts);
  }

  private findAmountInLine(line: string): number | null {
    // Cherche un montant sur la ligne (ex: "45,90", "1 234,56", "45.90")
    const matches = line.match(/\d{1,3}(?:[\s.]?\d{3})*[,\.]\d{2}/g);
    if (!matches || matches.length === 0) return null;

    const amounts = matches
      .map((m) => this.parseAmount(m))
      .filter((a) => a > 0);

    if (amounts.length === 0) return null;
    return amounts[amounts.length - 1]; // Prend le dernier (souvent le total sur la ligne)
  }

  private extractAllAmounts(text: string): number[] {
    const matches = text.match(/\d{1,3}(?:[\s.]?\d{3})*[,\.]\d{2}/g) || [];
    return matches.map((m) => this.parseAmount(m)).filter((a) => a > 0);
  }

  private parseAmount(str: string): number {
    let s = str.replace(/\s/g, '');
    // Format français : 1.234,56 ou 45,90 → decimal = virgule
    if (s.match(/,\d{2}$/)) {
      s = s.replace(/\./g, '').replace(',', '.');
    }
    // Format anglais : 1,234.56 ou 45.90 → decimal = point
    else if (s.match(/\.\d{2}$/)) {
      s = s.replace(/,/g, '');
    }
    const val = parseFloat(s);
    return isNaN(val) ? 0 : val;
  }

  // ─── Type de document ────────────────────────────────────────────────────────

  private detectDocumentType(text: string): string {
    const upper = text.toUpperCase();
    for (const [type, keywords] of Object.entries(DOC_TYPE_KEYWORDS)) {
      if (keywords.some((k) => upper.includes(k))) return type;
    }
    return 'autre';
  }

  private detectExpenseType(text: string): string | null {
    const upper = this.normalizeText(text);

    let bestLabel: string | null = null;
    let bestScore = 0;

    for (const { label, keywords } of EXPENSE_TYPE_KEYWORDS) {
      const score = keywords.filter((k) => upper.includes(k)).length;
      if (score > bestScore) {
        bestScore = score;
        bestLabel = label;
      }
    }

    return bestLabel;
  }

  // ─── Calcul du score ─────────────────────────────────────────────────────────

  private buildScoreResult(
    declaredAmount: number,
    extractedAmount: number | null,
    documentType: string,
    analyzedAt: string,
  ): ComplianceResult {
    if (extractedAmount === null) {
      return {
        score: 25,
        declaredAmount,
        extractedAmount: null,
        difference: null,
        differencePercent: null,
        reason: 'Montant introuvable dans le document',
        details: `Type détecté: ${documentType}. Aucun montant total identifiable.`,
        documentType,
        isDuplicate: false,
        duplicateIds: [],
        analyzedAt,
        fileHashDuplicate: false,
        fileHashDuplicateIds: [],
        foreignCurrency: false,
        documentModified: false,
        vatDiscrepancy: false,
        vatDetails: null,
        monthlyCapExceeded: false,
        monthlyTotal: null,
        typeAmountExceeded: false,
        typeAmountDetails: null,
        weeklyRestaurantExceeded: false,
        weeklyRestaurantCount: 0,
        penalties: [],
      };
    }

    const difference = Math.abs(declaredAmount - extractedAmount);
    const differencePercent =
      extractedAmount > 0 ? (difference / extractedAmount) * 100 : 100;

    let score: number;
    let reason: string;

    if (differencePercent < 1) {
      score = 100;
      reason = 'Montants conformes';
    } else if (differencePercent < 5) {
      score = 85;
      reason = `Écart mineur (${differencePercent.toFixed(1)}%)`;
    } else if (differencePercent < 10) {
      score = 65;
      reason = `Écart modéré (${differencePercent.toFixed(1)}%)`;
    } else if (differencePercent < 20) {
      score = 40;
      reason = `Écart important (${differencePercent.toFixed(1)}%)`;
    } else {
      score = 10;
      reason = `Écart critique (${differencePercent.toFixed(1)}%)`;
    }

    return {
      score,
      declaredAmount,
      extractedAmount,
      difference: parseFloat(difference.toFixed(2)),
      differencePercent: parseFloat(differencePercent.toFixed(2)),
      reason,
      details: `Document: ${documentType}. Déclaré: ${declaredAmount}€ — Extrait: ${extractedAmount}€.`,
      documentType,
      isDuplicate: false,
      duplicateIds: [],
      analyzedAt,
      fileHashDuplicate: false,
      fileHashDuplicateIds: [],
      foreignCurrency: false,
      documentModified: false,
      vatDiscrepancy: false,
      vatDetails: null,
      monthlyCapExceeded: false,
      monthlyTotal: null,
      typeAmountExceeded: false,
      typeAmountDetails: null,
      weeklyRestaurantExceeded: false,
      weeklyRestaurantCount: 0,
      penalties: [],
    };
  }

  private buildNoFileResult(declaredAmount: number, analyzedAt: string): ComplianceResult {
    return {
      score: 0,
      declaredAmount,
      extractedAmount: null,
      difference: null,
      differencePercent: null,
      reason: 'Aucun justificatif joint',
      details: 'La note de frais ne contient pas de justificatif.',
      documentType: null,
      isDuplicate: false,
      duplicateIds: [],
      analyzedAt,
      fileHashDuplicate: false,
      fileHashDuplicateIds: [],
      foreignCurrency: false,
      documentModified: false,
      vatDiscrepancy: false,
      vatDetails: null,
      monthlyCapExceeded: false,
      monthlyTotal: null,
      typeAmountExceeded: false,
      typeAmountDetails: null,
      weeklyRestaurantExceeded: false,
      weeklyRestaurantCount: 0,
      penalties: [],
    };
  }

  // ─── Hash fichier ────────────────────────────────────────────────────────────

  private computeFileHash(filePath: string): string {
    const buffer = fs.readFileSync(filePath);
    return crypto.createHash('md5').update(new Uint8Array(buffer)).digest('hex');
  }

  private async checkFileHashDuplicate(
    currentId: string,
    fileHash: string,
  ): Promise<{ isDuplicate: boolean; duplicateIds: string[] }> {
    const duplicates = await this.noteFraisModel
      .find({ _id: { $ne: currentId }, fileHash })
      .select('_id')
      .lean()
      .exec();
    return {
      isDuplicate: duplicates.length > 0,
      duplicateIds: duplicates.map((d: any) => d._id.toString()),
    };
  }

  // ─── Devise étrangère ────────────────────────────────────────────────────────

  private detectForeignCurrency(text: string): boolean {
    const upper = text.toUpperCase();
    const foreignPatterns = [
      /\$\s*\d/, /£\s*\d/, /¥\s*\d/,
      /\b\d+[\s,.]*\d*\s*USD\b/, /\b\d+[\s,.]*\d*\s*GBP\b/, /\b\d+[\s,.]*\d*\s*CHF\b/,
      /\bUSD\s*\d/, /\bGBP\s*\d/, /\bJPY\s*\d/, /\bCHF\s*\d/,
      /\bCAD\s*\d/, /\bAUD\s*\d/,
    ];
    return foreignPatterns.some((p) => p.test(upper));
  }

  // ─── Document modifié ────────────────────────────────────────────────────────

  private async checkDocumentModified(filePath: string): Promise<boolean> {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const parsed = await pdf(dataBuffer);
      const info = parsed.info as any;
      if (!info?.CreationDate || !info?.ModDate) return false;
      const creation = new Date(info.CreationDate).getTime();
      const mod = new Date(info.ModDate).getTime();
      // Modifié si la date de modification dépasse la création de plus de 60s
      return mod - creation > 60000;
    } catch {
      return false;
    }
  }

  // ─── Écart de TVA ────────────────────────────────────────────────────────────

  private checkVatDiscrepancy(text: string): { hasDiscrepancy: boolean; details: string | null } {
    const upper = this.normalizeText(text);

    const extractNearAmount = (keyword: string): number | null => {
      const idx = upper.indexOf(keyword);
      if (idx === -1) return null;
      const segment = upper.slice(idx, idx + 60);
      const match = segment.match(/\d{1,3}(?:[\s.]?\d{3})*[,.]\d{2}/);
      if (!match) return null;
      return this.parseAmount(match[0]);
    };

    const ht = extractNearAmount('TOTAL HT (') ?? extractNearAmount('TOTAL HT') ?? extractNearAmount('MONTANT HT') ?? extractNearAmount(' HT ');
    const ttc = extractNearAmount('TOTAL TTC (') ?? extractNearAmount('MONTANT TTC') ?? extractNearAmount('NET A PAYER') ?? extractNearAmount('NET À PAYER') ?? extractNearAmount('REGLEMENTS');

    if (ht === null || ttc === null) return { hasDiscrepancy: false, details: null };

    // Sommer toutes les lignes "Dont TVA" pour gérer plusieurs taux (20%, 10%, 0%...)
    let tvaTotal = 0;
    let tvaFound = false;
    let searchFrom = 0;
    while (true) {
      const idx = upper.indexOf('DONT TVA', searchFrom);
      if (idx === -1) break;
      const segment = upper.slice(idx, idx + 80);
      // Supprimer le taux entre parenthèses ex: "(20,00%)" avant de chercher le montant
      const segmentClean = segment
        .replace(/\(\s*\d{1,3}[,.]\d{2}\s*%\s*\)/g, '') // supprimer le taux ex: (20,00%)
        .replace(/(\d)\s{1,4}(\d)/g, '$1$2');            // recoller les chiffres fragmentés ex: "2  59,80" → "259,80"
      const match = segmentClean.match(/\d{1,3}(?:[\s.]?\d{3})*[,.]\d{2}/);
      if (match) {
        const val = this.parseAmount(match[0]);
        if (val >= 0) {
          tvaTotal += val;
          tvaFound = true;
        }
      }
      searchFrom = idx + 8;
    }

    // Fallback si pas de "Dont TVA" : calculer TVA = TTC - HT
    if (!tvaFound) {
      // Vérification directe TTC vs HT (sans TVA explicite)
      return { hasDiscrepancy: false, details: null };
    }

    const computed = parseFloat((ht + tvaTotal).toFixed(2));
    // Tolérance de 2€ pour les éco-parts et autres taxes mineures
    const diff = Math.abs(computed - ttc);

    if (diff > 2) {
      return {
        hasDiscrepancy: true,
        details: `HT(${ht}€) + TVA(${tvaTotal}€) = ${computed}€ ≠ TTC déclaré(${ttc}€), écart: ${diff.toFixed(2)}€`,
      };
    }
    return { hasDiscrepancy: false, details: null };
  }

  // ─── Plafond mensuel ─────────────────────────────────────────────────────────

  private async checkMonthlyCap(
    currentId: string,
    userId: string,
    month: string,
    currentAmount: number,
    cap = 2500,
  ): Promise<{ exceeded: boolean; total: number }> {
    const others = await this.noteFraisModel
      .find({ _id: { $ne: currentId }, userId, month })
      .select('amount')
      .lean()
      .exec();
    const total = others.reduce((sum: number, n: any) => sum + (Number(n.amount) || 0), 0) + currentAmount;
    return { exceeded: total > cap, total };
  }

  // ─── Plafonds par type ───────────────────────────────────────────────────────

  private checkTypeAmountLimit(
    type: string,
    amount: number,
  ): { exceeded: boolean; details: string | null } {
    const restaurantTypes = ['Restaurant', 'restaurant'];
    const kmTypes = ['Indemnités kilométrique', 'INDEMNITEKM', 'indemnités kilométrique'];

    if (restaurantTypes.includes(type) && amount > 100) {
      return { exceeded: true, details: `Repas restaurant > 100€ (${amount}€)` };
    }
    if (kmTypes.includes(type) && amount > 2000) {
      return { exceeded: true, details: `Indemnités kilométriques > 2000€ (${amount}€)` };
    }
    return { exceeded: false, details: null };
  }

  // ─── > 3 repas restaurant / semaine ──────────────────────────────────────────

  private async checkWeeklyRestaurantCount(
    currentId: string,
    userId: string,
    reqDate: string,
  ): Promise<{ exceeded: boolean; count: number }> {
    try {
      const date = new Date(reqDate);
      if (isNaN(date.getTime())) return { exceeded: false, count: 1 };

      // Semaine lundi-dimanche
      const day = date.getDay(); // 0=dim
      const monday = new Date(date);
      monday.setDate(date.getDate() - (day === 0 ? 6 : day - 1));
      monday.setHours(0, 0, 0, 0);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);

      const restaurantTypes = ['Restaurant', 'restaurant'];
      const count = await this.noteFraisModel.countDocuments({
        _id: { $ne: currentId },
        userId,
        type: { $in: restaurantTypes },
        reqDate: {
          $gte: monday.toISOString(),
          $lte: sunday.toISOString(),
        },
      });

      // +1 pour la note courante
      const total = count + 1;
      return { exceeded: total > 3, count: total };
    } catch {
      return { exceeded: false, count: 1 };
    }
  }

  // ─── Analyse IA via Claude API ─────────────────────────────────────────────

  async analyzeWithClaude(
    text: string,
    declaredAmount: number,
    declaredType: string,
  ): Promise<{
    extractedAmount: number | null;
    detectedType: string | null;
    documentType: string | null;
    anomalies: string[];
    confidence: number;
    summary: string;
  }> {
    if (!this.anthropic) {
      this.logger.warn('[Claude] API non configurée, fallback sur extraction classique');
      return {
        extractedAmount: this.extractTotalAmount(text),
        detectedType: this.detectExpenseType(text),
        documentType: this.detectDocumentType(text),
        anomalies: [],
        confidence: 0,
        summary: 'Analyse IA non disponible',
      };
    }

    try {
      this.logger.log('[Claude] Envoi du texte pour analyse IA...');

      const prompt = `Tu es un expert-comptable spécialisé dans la vérification de notes de frais.
Analyse le texte extrait de ce justificatif et retourne un JSON strict (sans markdown, sans commentaire).

Texte du justificatif :
"""
${text.substring(0, 3000)}
"""

Informations déclarées par le consultant :
- Montant déclaré : ${declaredAmount}€
- Type déclaré : ${declaredType || 'non spécifié'}

Retourne UNIQUEMENT un objet JSON avec ces champs :
{
  "extractedAmount": <nombre ou null si introuvable — le montant TTC total du justificatif>,
  "detectedType": <string — le type de dépense parmi : "Restaurant", "Titre de transport", "Indemnités kilométrique", "Télephonie", "Télétravail", "Matriel", "Autre">,
  "documentType": <string — "facture", "reçu", "ticket", "note_de_restaurant", "autre">,
  "anomalies": [<liste de strings décrivant les anomalies détectées>],
  "confidence": <nombre 0-100 — confiance dans l'analyse>,
  "summary": <string — résumé en 1-2 phrases de l'analyse>
}

Anomalies à détecter :
- Écart entre montant déclaré et montant extrait (>5%)
- Document illisible ou incomplet
- Type de dépense incohérent avec le document
- Montant anormalement élevé pour le type
- Date manquante ou incohérente
- Informations du prestataire manquantes (nom, adresse, SIRET)
- TVA incohérente`;

      const response = await this.anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }],
      });

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Réponse Claude invalide');
      }

      const parsed = JSON.parse(content.text);
      this.logger.log(`[Claude] Analyse OK — montant extrait: ${parsed.extractedAmount}€, type: ${parsed.detectedType}, confiance: ${parsed.confidence}%`);

      return {
        extractedAmount: parsed.extractedAmount ?? null,
        detectedType: parsed.detectedType ?? null,
        documentType: parsed.documentType ?? null,
        anomalies: parsed.anomalies ?? [],
        confidence: parsed.confidence ?? 0,
        summary: parsed.summary ?? '',
      };
    } catch (err: any) {
      this.logger.error(`[Claude] Erreur: ${err.message}`);
      // Fallback sur l'extraction classique
      return {
        extractedAmount: this.extractTotalAmount(text),
        detectedType: this.detectExpenseType(text),
        documentType: this.detectDocumentType(text),
        anomalies: [],
        confidence: 0,
        summary: `Erreur IA: ${err.message}`,
      };
    }
  }
}
