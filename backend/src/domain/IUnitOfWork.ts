import { IPostRepository } from './repositories/IPostRepository';
import { IThreadRepository } from './repositories/IThreadRepository';
import { ICategoryRepository } from './repositories/ICategoryRepository';
import { IThreadSubscriptionRepository } from './repositories/IThreadSubscriptionRepository';

export interface IUnitOfWork {
  postRepository: IPostRepository;
  threadRepository: IThreadRepository;
  categoryRepository: ICategoryRepository;
  threadSubscriptionRepository: IThreadSubscriptionRepository;
  run<T>(work: (uow: IUnitOfWork) => Promise<T>): Promise<T>;
}
