import { create } from 'zustand';
import { ValidationTree } from '../interfaces/validation-tree.interface.ts';

type ErrorValidationStore = {
  errorsByScope: Record<string, ValidationTree | null>;
  setErrors: (scope: string, errors: ValidationTree | null) => void;
  resetErrors: (scope: string) => void;
  resetAllErrors: () => void;
};

export const errorValidationStore = create<ErrorValidationStore>((set) => ({
  errorsByScope: {},
  setErrors: (scope, errors) =>
    set((state) => ({
      errorsByScope: {
        ...state.errorsByScope,
        [scope]: errors,
      },
    })),
  resetErrors: (scope) =>
    set((state) => ({
      errorsByScope: {
        ...state.errorsByScope,
        [scope]: null,
      },
    })),
  resetAllErrors: () => set({ errorsByScope: {} }),
}));
