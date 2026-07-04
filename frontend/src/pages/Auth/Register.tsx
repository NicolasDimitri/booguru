import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signUpSchema, type SignUpFormValues } from '@utils/schemas';
import { signUp } from '@services/authService';
import { Input, Button, Logo } from '@components/ui';
import toast from 'react-hot-toast';
import './Auth.css';

/** Página de cadastro de nova conta de cliente. */
export function Register() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({ resolver: zodResolver(signUpSchema) });

  async function onSubmit(values: SignUpFormValues) {
    setIsSubmitting(true);
    try {
      await signUp(values);
      toast.success('Conta criada! Verifique seu e-mail para confirmar o cadastro.');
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
        <h1>Crie sua conta</h1>
        <p className="auth-card__subtitle">É rápido e você poderá acompanhar seus pedidos.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="auth-form">
          <Input
            label="Nome completo"
            placeholder="Seu nome"
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            label="E-mail"
            type="email"
            placeholder="seuemail@exemplo.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Telefone (opcional)"
            placeholder="(83) 99999-9999"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Senha"
            type="password"
            placeholder="Mínimo 6 caracteres"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirme a senha"
            type="password"
            placeholder="Repita a senha"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
            Criar conta
          </Button>
        </form>

        <p className="auth-card__footer">
          Já tem uma conta? <Link to="/entrar">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
