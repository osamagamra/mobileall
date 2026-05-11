import { Controller, Query } from '@nestjs/common';
import {
  Get,
  Post,
  Body,
  UseGuards,
  Put,
  Param,
  NotFoundException,
  Delete,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { NotificationService, NotifDTO } from 'src/notification/notification.service';

@Controller('api/notifcation')
export class NotificationController {
  constructor(private NotificationService: NotificationService) {}

  // ── GET paginé ────────────────────────────────────────────────────────────────
  // ?limit=30&skip=0  (défaut : 30 dernières)
  // Réponse : { list, total, unreadCount }
  @UseGuards(JwtAuthGuard)
  @Get('/:userId')
  async findnotifByUserId(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
  ) {
    return this.NotificationService.findnotifByUserId(
      userId,
      limit ? parseInt(limit, 10) : 30,
      skip ? parseInt(skip, 10) : 0,
    );
  }

  // ── Badge count (non lues 7 derniers jours) ───────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Get('/:userId/count/unread')
  async countUnread(@Param('userId') userId: string) {
    return this.NotificationService.countUnread(userId);
  }

  // ── Ajouter manuellement (API publique conservée) ─────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Post('/:userId')
  async addNotif(
    @Param('userId') userId: string,
    @Body() notifDTO: NotifDTO,
  ) {
    await this.NotificationService.addNotif(userId, notifDTO);
    return { ok: true };
  }

  // ── Marquer une notif comme lue (par _id MongoDB) ─────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Put('/:userId/:notifId')
  async updateNotifByUserID(
    @Param('userId') userId: string,
    @Param('notifId') notifId: string,
  ) {
    return this.NotificationService.updateNotifByUserID(userId, notifId);
  }

  // ── Tout marquer comme lu ─────────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Put('/:userId')
  async updateAllNotifByUserID(@Param('userId') userId: string) {
    return this.NotificationService.updateAllNotifByUserID(userId);
  }

  // ── Supprimer une notif ───────────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Delete('/:userId/:notifId')
  async deletenotif(
    @Param('userId') userId: string,
    @Param('notifId') notifId: string,
  ) {
    const result = await this.NotificationService.deletenotif(userId, notifId);
    if (!result) throw new NotFoundException('Notification does not exist!');
    return result;
  }

  // ── Tout supprimer ────────────────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Delete('/:userId')
  async deleteAllnotif(@Param('userId') userId: string) {
    const result = await this.NotificationService.deleteAllnotif(userId);
    if (!result) throw new NotFoundException('Notification does not exist!');
    return result;
  }
}
