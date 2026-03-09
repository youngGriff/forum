import 'axios';

declare module 'axios' {
  export interface AxiosRequestConfig<D = any> {
    validationScope?: string;
  }

  export interface InternalAxiosRequestConfig<D = any> {
    validationScope?: string;
  }
}
