import { Module } from "@nestjs/common";
import { MulterModule } from "@nestjs/platform-express";
import { existsSync, mkdirSync } from "fs";
import { diskStorage } from "multer";
import { extname } from "path";
import { randomUUID } from "crypto";
import { TicketsController } from "./tickets.controller";
import { TicketsService } from "./tickets.service";

const uploadDir = "uploads/tickets";
if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

@Module({
  imports: [
    MulterModule.register({
      storage: diskStorage({
        destination: uploadDir,
        filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${extname(file.originalname)}`)
      }),
      limits: { fileSize: 100 * 1024 * 1024 }
    })
  ],
  controllers: [TicketsController],
  providers: [TicketsService],
  exports: [TicketsService]
})
export class TicketsModule {}
