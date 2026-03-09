import { IPostRepository } from './repositories/IPostRepository';
import { IThreadRepository } from './repositories/IThreadRepository';
import { ICategoryRepository } from './repositories/ICategoryRepository';

export interface IUnitOfWork {
  postRepository: IPostRepository;
  threadRepository: IThreadRepository;
  categoryRepository: ICategoryRepository;
  run<T>(work: (uow: IUnitOfWork) => Promise<T>): Promise<T>;
}
