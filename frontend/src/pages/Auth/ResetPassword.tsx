import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { updatePassword } from '@services/authService';
import { Input, Button, Logo } from '@components/ui';
import toast from 'react-hot-toast';
import './Auth.css';

const resetPasswordSchema = z
  .object({
    password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  });
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/**
 * Página acessada via link enviado por e-mail (após ForgotPassword), onde
 * o usuário define uma nova senha. O Supabase já autentica o usuário
 * temporariamente a partir do token presente na URL.
 */
export function ResetPassword() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema) });

  async function onSubmit(values: ResetPasswordValues) {
    setIsSubmitting(true);
    try {
      await updatePassword(values.password);
      toast.success('Senha atualizada com sucesso!');
      navigate('/entrar');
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
        <h1>Defina sua nova senha</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="auth-form">
          <Input
            label="Nova senha"
            type="password"
            placeholder="Mínimo 6 caracteres"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirme a nova senha"
            type="password"
            placeholder="Repita a senha"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
            Atualizar senha
          </Button>
        </form>
      </div>
    </div>
  );
}
