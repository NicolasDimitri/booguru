import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@lib/supabase';
import { useCategories } from '@hooks/useCategories';
import { Button, Card, Input } from '@components/ui';
import toast from 'react-hot-toast';
import './AdminCategories.css';

/** Página de criação e listagem de categorias de produto. */
export function AdminCategories() {
  const { categories: initialCategories } = useCategories();
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  function slugify(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('categories')
        .insert({ name: name.trim(), slug: slugify(name) })
        .select()
        .single();

      if (error) throw error;

      setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setName('');
      toast.success('Categoria criada!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Remover esta categoria? Produtos associados ficarão sem categoria.')) return;

    try {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="admin-categories">
      <h1>Categorias</h1>

      <Card className="admin-categories__form-card">
        <form onSubmit={handleCreate} className="admin-categories__form">
          <Input
            label="Nova categoria"
            placeholder="Ex: Bonecas"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" isLoading={isSubmitting}>
            Adicionar
          </Button>
        </form>
      </Card>

      <div className="admin-categories__list">
        {categories.map((category) => (
          <Card key={category.id} className="admin-categories__item">
            <span>{category.name}</span>
            <button onClick={() => handleDelete(category.id)} aria-label={`Remover categoria ${category.name}`}>
              ✕
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
