import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { KanbanService } from './kanban.service';
import {
  AddAttachmentsDTO,
  AddCommentDTO,
  CreateBoardDTO,
  CreateCardDTO,
  CreateColumnDTO,
  MoveCardDTO,
  ShareBoardDTO,
  UpdateBoardDTO,
  UpdateCardDTO,
  UpdateColumnDTO,
} from './dtos/kanbanDTO';

@Controller('api/kanban')
export class KanbanController {
  constructor(private readonly kanban: KanbanService) {}

  // ---------- Boards ----------
  @Get('/boards')
  listBoards(@Query('organisationId') organisationId?: string) {
    return this.kanban.listBoards(organisationId);
  }

  @Post('/boards')
  createBoard(@Body() dto: CreateBoardDTO) {
    return this.kanban.createBoard(dto);
  }

  @Get('/boards/:boardId')
  getBoard(
    @Param('boardId') boardId: string,
    @Query('token') token?: string,
    @Headers('x-kanban-token') headerToken?: string,
  ) {
    return this.kanban.getBoard(boardId, token || headerToken);
  }

  @Get('/boards/:boardId/members')
  listMembers(@Param('boardId') boardId: string) {
    return this.kanban.listMembers(boardId);
  }

  @Post('/boards/:boardId/share')
  shareBoard(@Param('boardId') boardId: string, @Body() dto: ShareBoardDTO) {
    return this.kanban.shareBoard(boardId, dto);
  }

  /**
   * Guest invite acceptance. Returns board data + member email.
   */
  @Get('/invite/:token')
  acceptInvite(@Param('token') token: string) {
    return this.kanban.acceptInvite(token);
  }

  @Patch('/boards/:boardId')
  updateBoard(@Param('boardId') boardId: string, @Body() dto: UpdateBoardDTO) {
    return this.kanban.updateBoard(boardId, dto);
  }

  @Delete('/boards/:boardId')
  deleteBoard(@Param('boardId') boardId: string) {
    return this.kanban.deleteBoard(boardId);
  }

  // ---------- Columns ----------
  @Post('/boards/:boardId/columns')
  createColumn(
    @Param('boardId') boardId: string,
    @Body() dto: CreateColumnDTO,
  ) {
    return this.kanban.createColumn(boardId, dto);
  }

  @Patch('/columns/:columnId')
  updateColumn(
    @Param('columnId') columnId: string,
    @Body() dto: UpdateColumnDTO,
  ) {
    return this.kanban.updateColumn(columnId, dto);
  }

  @Delete('/columns/:columnId')
  deleteColumn(@Param('columnId') columnId: string) {
    return this.kanban.deleteColumn(columnId);
  }

  // ---------- Cards ----------
  @Post('/columns/:columnId/cards')
  createCard(@Param('columnId') columnId: string, @Body() dto: CreateCardDTO) {
    return this.kanban.createCard(columnId, dto);
  }

  @Patch('/cards/:cardId')
  updateCard(@Param('cardId') cardId: string, @Body() dto: UpdateCardDTO) {
    return this.kanban.updateCard(cardId, dto);
  }

  @Delete('/cards/:cardId')
  deleteCard(@Param('cardId') cardId: string) {
    return this.kanban.deleteCard(cardId);
  }

  @Post('/cards/:cardId/move')
  moveCard(@Param('cardId') cardId: string, @Body() dto: MoveCardDTO) {
    return this.kanban.moveCard(cardId, dto);
  }

  // ---------- Comments ----------
  @Post('/cards/:cardId/comments')
  addComment(@Param('cardId') cardId: string, @Body() dto: AddCommentDTO) {
    return this.kanban.addComment(cardId, dto);
  }

  @Delete('/cards/:cardId/comments/:commentId')
  deleteComment(
    @Param('cardId') cardId: string,
    @Param('commentId') commentId: string,
  ) {
    return this.kanban.deleteComment(cardId, commentId);
  }

  // ---------- Attachments ----------
  @Post('/cards/:cardId/attachments')
  addAttachments(
    @Param('cardId') cardId: string,
    @Body() dto: AddAttachmentsDTO,
  ) {
    return this.kanban.addAttachments(cardId, dto);
  }

  @Delete('/cards/:cardId/attachments/:attachmentId')
  removeAttachment(
    @Param('cardId') cardId: string,
    @Param('attachmentId') attachmentId: string,
  ) {
    return this.kanban.removeAttachment(cardId, attachmentId);
  }
}
