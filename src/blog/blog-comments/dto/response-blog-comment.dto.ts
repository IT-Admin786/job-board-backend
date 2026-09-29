import { ApiProperty } from '@nestjs/swagger';

import { BlogCommentStatusEnum } from '@/blog/types';
import { BaseResponseDto } from '@/shared/dto';

export class BlogCommentUserResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ type: String, example: 'Doe', nullable: true })
  lastName: string | null;

  @ApiProperty({
    type: String,
    example: 'https://example.com/contacts/john-doe.jpg',
    nullable: true,
  })
  profileUrl: string | null;
}

export class BlogCommentReplyResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '530cc94c-9714-4bdd-a8f0-20f840b94c66' })
  blogCommentId: string;

  @ApiProperty({ example: '0776f4c2-b2c7-4aee-9347-330d697d4d00' })
  blogId: string;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  userId: string;

  @ApiProperty({
    type: String,
    example: '5b310af4-9652-4e76-a2f7-faade211f803',
    nullable: true,
  })
  parentCommentId: string | null;

  @ApiProperty({ example: 'Very useful article' })
  comment: string;

  @ApiProperty({
    enum: BlogCommentStatusEnum,
    example: BlogCommentStatusEnum.ACTIVE,
  })
  status: BlogCommentStatusEnum;

  @ApiProperty({ type: BlogCommentUserResponseDto })
  user: BlogCommentUserResponseDto;
}

export class BlogCommentResponseDto extends BlogCommentReplyResponseDto {
  @ApiProperty({ type: [BlogCommentReplyResponseDto] })
  replies: BlogCommentReplyResponseDto[];
}
