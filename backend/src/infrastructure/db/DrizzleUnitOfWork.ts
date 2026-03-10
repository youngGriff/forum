import { IUnitOfWork } from '../../domain/IUnitOfWork';
import { IPostRepository } from '../../domain/repositories/IPostRepository';
import { IThreadRepository } from '../../domain/repositories/IThreadRepository';
import { ICategoryRepository } from '../../domain/repositories/ICategoryRepository';
import { IThreadSubscriptionRepository } from '../../domain/repositories/IThreadSubscriptionRepository';
import { Db } from './index';

type RepoFactory = (db: Db) => {
  postRepository: IPostRepository;
  threadRepository: IThreadRepository;
  categoryRepository: ICategoryRepository;
  threadSubscriptionRepository: IThreadSubscriptionRepository;
};

export class DrizzleUnitOfWork implements IUnitOfWork {
  public postRepository: IPostRepository;
  public threadRepository: IThreadRepository;
  public categoryRepository: ICategoryRepository;
  public threadSubscriptionRepository: IThreadSubscriptionRepository;

  constructor(
    private readonly db: Db,
    private readonly repoFactory: RepoFactory,
  ) {
    const repos = repoFactory(db);
    this.postRepository = repos.postRepository;
    this.threadRepository = repos.threadRepository;
    this.categoryRepository = repos.categoryRepository;
    this.threadSubscriptionRepository = repos.threadSubscriptionRepository;
  }

  async run<T>(work: (uow: IUnitOfWork) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      const txUow = new DrizzleUnitOfWork(tx as Db, this.repoFactory);
      return work(txUow);
    });
  }
}
