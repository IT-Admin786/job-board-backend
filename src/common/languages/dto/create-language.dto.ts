import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CreateLanguageDto {
  @ApiProperty({
    description: 'name of the language',
  })
  @IsString()
  @Length(2, 100)
  name: string;
}
