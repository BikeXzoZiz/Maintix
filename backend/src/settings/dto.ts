import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

export class RequesterPolicyItemDto {
  @IsString()
  roleKey!: string;

  @IsBoolean()
  canCreateTicket!: boolean;
}

export class UpdateRequesterPoliciesDto {
  @IsArray()
  policies!: RequesterPolicyItemDto[];
}

export class SlaPolicyDto {
  @IsString()
  category!: string;

  @IsIn(["critical", "high", "medium", "low"])
  priority!: string;

  @IsInt()
  @Min(1)
  responseMins!: number;

  @IsIn(["business_hours", "24_7"])
  calendarMode!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  dueSoonMins?: number;
}

export class WorkCalendarDto {
  @IsString()
  timezone!: string;

  @IsArray()
  workingDays!: number[];

  @IsString()
  startTime!: string;

  @IsString()
  endTime!: string;

  @IsOptional()
  holidays?: unknown[];

  @IsIn(["business_hours", "24_7"])
  calendarMode!: string;
}
