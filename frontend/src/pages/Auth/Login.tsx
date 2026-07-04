import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema, type SignInFormValues } from '@utils/schemas';
import { signIn } from '@services/authService';
import { Input, Button, Logo } from '@components/ui';
import toast from 'react-hot-toast';
import './Auth.css';

/** Página de login, redireciona para a rota de origem após autenticar. */
export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormValues>({ resolver: zodResolver(signInSchema) });

  const redirectTo = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/';

  async function onSubmit(values: SignInFormValues) {
    setIsSubmitting(true);
    try {
      await signIn(values);
      navigate(redirectTo);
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
        <h1>Bem-vindo(a) de volta!</h1>
        <p className="auth-card__subtitle">Entre na sua conta para continuar comprando.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="auth-form">
          <Input
            label="E-mail"
            type="email"
            placeholder="seuemail@exemplo.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Senha"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <Link to="/esqueci-senha" className="auth-form__forgot-link">
            Esqueci minha senha
          </Link>

          <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
            Entrar
          </Button>
        </form>

        <p className="auth-card__footer">
          Não tem uma conta? <Link to="/cadastrar">Criar conta</Link>
        </p>
      </div>
    </div>
  );
}
