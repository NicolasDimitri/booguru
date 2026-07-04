import { useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@contexts/AuthContext';
import { updateOwnProfile } from '@services/authService';
import { uploadAvatar, getAvatarUrl } from '@lib/storage';
import { Input, Button } from '@components/ui';
import { formatPhone } from '@utils/validators';
import toast from 'react-hot-toast';
import './Account.css';

interface ProfileFormValues {
  full_name: string;
  phone: string;
}

/** Página onde o cliente edita nome, telefone e foto do próprio perfil. */
export function ProfileSettings() {
  const { profile, user, refreshProfile } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const { register, handleSubmit, setValue, watch } = useForm<ProfileFormValues>({
    defaultValues: { full_name: profile?.full_name ?? '', phone: profile?.phone ?? '' },
  });

  const phone = watch('phone');

  async function onSubmit(values: ProfileFormValues) {
    if (!profile) return;
    setIsSubmitting(true);
    try {
      await updateOwnProfile(profile.id, values);
      await refreshProfile();
      toast.success('Dados atualizados!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !profile) return;

    setIsUploadingAvatar(true);
    try {
      const storagePath = await uploadAvatar(profile.id, file);
      await updateOwnProfile(profile.id, { avatar_url: storagePath });
      await refreshProfile();
      toast.success('Foto de perfil atualizada!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = '';
    }
  }

  return (
    <div className="profile-settings-wrapper">
      <div className="profile-settings__avatar">
        <img src={getAvatarUrl(profile?.avatar_url)} alt="Sua foto de perfil" />
        <label className="profile-settings__avatar-upload">
          {isUploadingAvatar ? 'Enviando...' : 'Alterar foto'}
          <input type="file" accept="image/*" onChange={handleAvatarUpload} hidden />
        </label>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="profile-settings">
        <Input label="Nome completo" {...register('full_name')} />
        <Input
          label="Telefone"
          value={phone}
          onChange={(e) => setValue('phone', formatPhone(e.target.value))}
          placeholder="(83) 99999-9999"
        />
        <Input label="E-mail" value={user?.email ?? ''} disabled hint="O e-mail não pode ser alterado." />
        <Button type="submit" isLoading={isSubmitting}>
          Salvar alterações
        </Button>
      </form>
    </div>
  );
}
