import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requestPasswordReset } from '@services/authService';
import { Input, Button, Logo } from '@components/ui';
import toast from 'react-hot-toast';
import './Auth.css';

const forgotPasswordSchema = z.object({
  email: z.string().email('E-mail inválido'),
});
type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

/** Página para solicitar o e-mail de redefinição de senha. */
export function ForgotPassword() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordValues) {
    setIsSubmitting(true);
    try {
      await requestPasswordReset(values.email);
      setIsSent(true);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-card__logo">
          <Logo size={56} />
        </Link>
        <h1>Esqueceu sua senha?</h1>
        <p className="auth-card__subtitle">
          Informe seu e-mail e enviaremos um link para você criar uma nova senha.
        </p>

        {isSent ? (
          <p className="auth-form__success">
            Pronto! Verifique sua caixa de entrada (e a pasta de spam) para o link de redefinição.
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="auth-form">
            <Input
              label="E-mail"
              type="email"
              placeholder="seuemail@exemplo.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
              Enviar link de redefinição
            </Button>
          </form>
        )}

        <p className="auth-card__footer">
          <Link to="/entrar">Voltar para o login</Link>
        </p>
      </div>
    </div>
  );
}
