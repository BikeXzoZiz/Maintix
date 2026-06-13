import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { Response } from "express";
import { mkdirSync } from "fs";
import { ok } from "../common/api-response";
import { AuthUser, CurrentUser } from "../common/current-user.decorator";
import { Permissions } from "../common/permissions.decorator";
import { AssignTicketDto, CommentDto, CreateTicketDto, TicketQueryDto, UpdateStatusDto, UpdateTicketDto } from "./dto";
import { TicketsService } from "./tickets.service";

const uploadDir = "uploads";
mkdirSync(uploadDir, { recursive: true });

@ApiBearerAuth()
@ApiTags("Tickets")
@Controller()
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get("tickets")
  @Permissions("ticket.view_all", "ticket.view_assigned", "ticket.view_own")
  list(@CurrentUser() user: AuthUser, @Query() query: TicketQueryDto) {
    return this.tickets.list(user, query);
  }

  @Post("tickets")
  @Permissions("ticket.create")
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto) {
    return ok(await this.tickets.create(user, dto));
  }

  @Get("tickets/:id")
  @Permissions("ticket.view_all", "ticket.view_assigned", "ticket.view_own")
  async get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.tickets.get(user, id));
  }

  @Patch("tickets/:id")
  @Permissions("ticket.update")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateTicketDto) {
    return ok(await this.tickets.update(user, id, dto));
  }

  @Post("tickets/:id/assign")
  @Permissions("ticket.assign")
  async assign(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: AssignTicketDto) {
    return ok(await this.tickets.assign(user, id, dto));
  }

  @Post("tickets/:id/status")
  @Permissions("ticket.update_status")
  async status(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateStatusDto) {
    return ok(await this.tickets.updateStatus(user, id, dto));
  }

  @Post("tickets/:id/close")
  @Permissions("ticket.close")
  async close(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: { resolutionNote?: string }) {
    return ok(await this.tickets.close(user, id, body.resolutionNote));
  }

  @Post("tickets/:id/cancel")
  @Permissions("ticket.cancel")
  async cancel(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: { reason?: string }) {
    return ok(await this.tickets.cancel(user, id, body.reason));
  }

  @Get("tickets/:id/timeline")
  @Permissions("ticket.view_all", "ticket.view_assigned", "ticket.view_own")
  async timeline(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.tickets.timeline(user, id));
  }

  @Post("tickets/:id/comments")
  @Permissions("ticket.comment")
  async comment(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: CommentDto) {
    return ok(await this.tickets.comments(user, id, dto.body));
  }

  @Get("tickets/:id/attachments")
  @Permissions("ticket.attachment.download")
  async attachments(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.tickets.attachments(user, id));
  }

  @Post("tickets/:id/attachments")
  @Permissions("ticket.attachment.upload")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { dest: uploadDir }))
  async upload(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { attachmentType: string; description?: string }
  ) {
    return ok(await this.tickets.upload(user, id, file, body.attachmentType, body.description));
  }

  @Get("attachments/:id/download")
  @Permissions("ticket.attachment.download")
  async download(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.tickets.download(user, id));
  }

  @Get("attachments/:id/raw")
  @Permissions("ticket.attachment.download")
  async raw(@CurrentUser() user: AuthUser, @Param("id") id: string, @Res() res: Response) {
    return res.sendFile(await this.tickets.rawPath(user, id), { root: process.cwd() });
  }

  @Delete("attachments/:id")
  @Permissions("ticket.attachment.delete")
  async delete(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.tickets.deleteAttachment(user, id));
  }
}
