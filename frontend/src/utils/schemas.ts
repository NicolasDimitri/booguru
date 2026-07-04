import { z } from 'zod';
import { isValidCpf, isValidPostalCode } from '@utils/validators';

/**
 * Schemas de validação centralizados, usados em conjunto com
 * react-hook-form + @hookform/resolvers/zod nos formulários da aplicação.
 */

export const addressSchema = z.object({
  label: z.string().min(1, 'Dê um nome para este endereço (ex: Casa)'),
  recipient_name: z.string().min(3, 'Informe o nome completo do destinatário'),
  postal_code: z.string().refine(isValidPostalCode, 'CEP inválido'),
  street: z.string().min(2, 'Informe a rua'),
  number: z.string().min(1, 'Informe o número'),
  complement: z.string().optional(),
  neighborhood: z.string().min(2, 'Informe o bairro'),
  city: z.string().min(2, 'Informe a cidade'),
  state: z.string().length(2, 'Use a sigla do estado (ex: PB)'),
});

export type AddressFormValues = z.infer<typeof addressSchema>;

export const creditCardSchema = z.object({
  holder_name: z.string().min(3, 'Informe o nome impresso no cartão'),
  number: z
    .string()
    .min(13, 'Número de cartão inválido')
    .max(19, 'Número de cartão inválido')
    .regex(/^\d+$/, 'Use apenas números'),
  exp_month: z.string().regex(/^(0[1-9]|1[0-2])$/, 'Mês inválido'),
  exp_year: z.string().regex(/^\d{4}$/, 'Ano inválido'),
  security_code: z.string().min(3, 'CVV inválido').max(4, 'CVV inválido'),
  holder_tax_id: z.string().refine(isValidCpf, 'CPF inválido'),
  installments: z.number().int().min(1).max(12),
});

export type CreditCardFormValues = z.infer<typeof creditCardSchema>;

export const signUpSchema = z
  .object({
    fullName: z.string().min(3, 'Informe seu nome completo'),
    email: z.string().email('E-mail inválido'),
    phone: z.string().optional(),
    password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  });

export type SignUpFormValues = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Informe sua senha'),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

export const productFormSchema = z.object({
  name: z.string().min(2, 'Informe o nome do produto'),
  slug: z
    .string()
    .min(2, 'Informe o slug')
    .regex(/^[a-z0-9-]+$/, 'Use apenas letras minúsculas, números e hífens'),
  description: z.string().min(10, 'Descreva melhor o produto'),
  short_description: z.string().optional(),
  category_id: z.string().uuid('Selecione uma categoria').optional().or(z.literal('')),
  price: z.number().positive('O preço deve ser maior que zero'),
  compare_at_price: z.number().nonnegative().optional(),
  stock_quantity: z.number().int().nonnegative('O estoque não pode ser negativo'),
  allow_backorder: z.boolean(),
  made_to_order: z.boolean(),
  production_days: z.number().int().positive().optional(),
  weight_grams: z.number().positive('Informe o peso em gramas'),
  height_cm: z.number().positive('Informe a altura em cm'),
  width_cm: z.number().positive('Informe a largura em cm'),
  length_cm: z.number().positive('Informe o comprimento em cm'),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
