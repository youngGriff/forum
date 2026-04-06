import { ForbiddenError, NotFoundError } from '../../errors';
import { IBanRepository } from '../../repositories/IBanRepository';
import { IPostRepository } from '../../repositories/IPostRepository';
import { IUserRepository } from '../../repositories/IUserRepository';
import { PostWithAuthor } from '../../types/PostWithAuthor';

export type UpdatePostInput = {
  requesterId: string;
  postId: string;
  content: string;
};

export class UpdatePostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: UpdatePostInput): Promise<PostWithAuthor> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    if (post.authorId !== input.requesterId) {
      throw new ForbiddenError('Not allowed to edit this post');
    }

    const updated = {
      ...post,
      content: input.content,
    };

    await this.postRepository.update(updated);

    const [author] = await this.userRepository.findPublicByIds([post.authorId]);
    if (!author) {
      throw new NotFoundError('Author not found');
    }

    return {
      ...updated,
      author,
    };
  }
}
