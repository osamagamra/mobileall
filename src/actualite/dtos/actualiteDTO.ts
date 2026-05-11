import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class comment {
  @IsString()
  userId: string;

  @IsString()
  date: string;

  @IsString()
  comment: string;

  @IsOptional()
  @IsArray()
  listReply?: comment[];
}
export class actualiteDTO {
  @IsString()
  imgUrl: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags: string[];

  @IsString()
  desc: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  favorite: string[];

  @IsBoolean()
  status: boolean;

  @IsOptional()
  @IsArray()
  comments?: comment[];
}
