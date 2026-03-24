import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type ModuleWithNamedExport<T extends ComponentType<any>> = {
  [key: string]: T;
};

export const lazyNamed = <T extends ComponentType<any>>(
  loader: () => Promise<ModuleWithNamedExport<T>>,
  exportName: string,
): LazyExoticComponent<T> =>
  lazy(async () => {
    const module = await loader();
    return { default: module[exportName] };
  });
