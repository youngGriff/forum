import { createContext, useEffect } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { errorValidationStore } from '../../../store/errorValidationStore.ts';

export type FormContextData = {
  form: UseFormReturn<any>;
  scope: string;
};

export const FormContext = createContext<FormContextData | null>(null);

export const FormWrapper: React.FC<{
  children: React.ReactNode;
  form: UseFormReturn<any>;
  scope: string;
}> = ({ children, form, scope }) => {
  useEffect(() => {
    errorValidationStore.getState().resetErrors(scope);
    return () => {
      errorValidationStore.getState().resetErrors(scope);
    };
  }, [scope]);

  return <FormContext.Provider value={{ form, scope }}>{children}</FormContext.Provider>;
};
