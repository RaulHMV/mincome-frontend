import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp } from 'aws-amplify/auth';
import i18n from '../../../i18n';
import { authErrorMessage, authErrorName } from '../../../lib/auth/auth-errors';
import { TERMS_VERSION } from '../../../lib/auth/terms';
import { registerSchema } from '../../../schemas/auth.schema';
import { INITIAL_REGISTER_VALUES } from '../Constants/registerConstants';
import { validateRegisterField, validateRegisterForm } from '../functions/registerHelpers';
import type { RegisterFormErrors, RegisterFormValues } from '../types/register.types';

/** Gestiona el estado, validación Zod (onBlur y submit) y el registro en Cognito. */
export function useRegisterForm() {
  const navigate = useNavigate();
  const [values, setValues] = useState<RegisterFormValues>(INITIAL_REGISTER_VALUES);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFocusTick, setSubmitFocusTick] = useState(0);

  useEffect(() => {
    if (submitFocusTick === 0) return;
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitFocusTick]);

  const updateField = <K extends keyof RegisterFormValues>(
    field: K,
    value: RegisterFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateField = (field: keyof RegisterFormValues) => {
    const fieldError = validateRegisterField(field, values);
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) {
        next[field] = fieldError;
      } else {
        delete next[field];
      }

      if ((field === 'name' || field === 'email') && values.password.length > 0) {
        const passwordError = validateRegisterField('password', values);
        if (passwordError) {
          next.password = passwordError;
        } else {
          delete next.password;
        }
      }

      if (field === 'password' && values.confirmPassword.length > 0) {
        const confirmError = validateRegisterField('confirmPassword', values);
        if (confirmError) {
          next.confirmPassword = confirmError;
        } else {
          delete next.confirmPassword;
        }
      }

      return next;
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setFormError(undefined);
    const validationErrors = validateRegisterForm(values);
    if (validationErrors) {
      setErrors(validationErrors);
      setIsSubmitting(false);
      setSubmitFocusTick((prev) => prev + 1);
      return;
    }

    const parsed = registerSchema.parse(values);
    setErrors({});
    try {
      const { nextStep } = await signUp({
        username: parsed.email,
        password: parsed.password,
        options: {
          userAttributes: {
            email: parsed.email,
            name: parsed.name,
            'custom:terminos_version': TERMS_VERSION,
          },
          // Después de confirmar el código entra solo, sin volver a escribir la contraseña.
          autoSignIn: true,
        },
      });
      if (nextStep.signUpStep === 'DONE') {
        navigate('/login', { state: { email: parsed.email, notice: i18n.t('auth:register.accountReadyNotice') } });
      } else {
        navigate(`/confirm-account?email=${encodeURIComponent(parsed.email)}`);
      }
    } catch (error) {
      const name = authErrorName(error);
      if (name === 'UsernameExistsException') {
        setErrors({ email: authErrorMessage(error) });
        setSubmitFocusTick((prev) => prev + 1);
      } else if (name === 'InvalidPasswordException') {
        setErrors({ password: authErrorMessage(error) });
        setSubmitFocusTick((prev) => prev + 1);
      } else {
        setFormError(authErrorMessage(error));
      }
      setIsSubmitting(false);
    }
  };

  return {
    values,
    errors,
    formError,
    isSubmitting,
    updateField,
    validateField,
    handleSubmit: (e: FormEvent<HTMLFormElement>) => void handleSubmit(e),
  };
}

