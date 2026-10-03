import { ApiProperty } from '@nestjs/swagger';

import { BlogCommentStatusEnum } from '@/blog/types';
import { BaseResponseDto } from '@/shared/dto';

export class BlogCommentReplyResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '530cc94c-9714-4bdd-a8f0-20f840b94c66' })
  blogCommentId: string;

  @ApiProperty({ example: '0776f4c2-b2c7-4aee-9347-330d697d4d00' })
  blogId: string;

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
    example: BlogCommentStatusEnum.APPROVED,
  })
  status: BlogCommentStatusEnum;

  @ApiProperty({ example: 3 })
  likeCount: number;
}

export class BlogCommentResponseDto extends BlogCommentReplyResponseDto {
  @ApiProperty({ type: [BlogCommentReplyResponseDto] })
  replies: BlogCommentReplyResponseDto[];
}

// A comment with the commenter's contact details, which only the commenter
// (in the create response) and admins get to see.
export class BlogCommentDetailResponseDto extends BlogCommentReplyResponseDto {
  @ApiProperty({ example: 'john.doe@example.com' })
  email: string;

  @ApiProperty({ example: '9876543210' })
  phone: string;
}

export class BlogCommentAdminResponseDto extends BlogCommentDetailResponseDto {
  @ApiProperty({ type: [BlogCommentDetailResponseDto] })
  replies: BlogCommentDetailResponseDto[];
}
