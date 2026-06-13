import { Transform } from "class-transformer";
import { IsEmail, IsIn, IsOptional, IsString } from "class-validator";
import { PaginationDto } from "../common/pagination.dto";

export class TicketQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsString()
  slaStatus?: string;
}

export class CreateTicketDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  buildingText?: string;

  @IsOptional()
  @IsString()
  floor?: string;

  @IsOptional()
  @IsString()
  unitText?: string;

  @IsOptional()
  @IsString()
  areaText?: string;

  @IsString()
  requesterName!: string;

  @IsOptional()
  @IsString()
  requesterPhone?: string;

  @IsOptional()
  @IsEmail()
  requesterEmail?: string;

  @IsString()
  category!: string;

  @IsIn(["critical", "high", "medium", "low"])
  priority!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @Transform(({ value }) => (value ? new Date(value) : undefined))
  preferredAccessStartAt?: Date;

  @IsOptional()
  @Transform(({ value }) => (value ? new Date(value) : undefined))
  preferredAccessEndAt?: Date;
}

export class UpdateTicketDto {
  @IsOptional()
  @IsString()
  locationText?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsIn(["critical", "high", "medium", "low"])
  priority?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class AssignTicketDto {
  @IsString()
  assignedToId!: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateStatusDto {
  @IsIn(["new", "acknowledged", "assigned", "in_progress", "waiting", "completed", "closed", "cancelled"])
  status!: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class CommentDto {
  @IsString()
  body!: string;
}
