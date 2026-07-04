import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productFormSchema, type ProductFormValues } from '@utils/schemas';
import { useCategories } from '@hooks/useCategories';
import {
  createProduct,
  updateProduct,
  fetchAllProductsForAdmin,
  fetchProductImages,
  addProductImage,
  removeProductImageRecord,
} from '@services/productService';
import { uploadProductImage, deleteProductImage, getProductImageUrl } from '@lib/storage';
import { brlToCents, centsToBrl } from '@utils/currency';
import { Input, Button, Card } from '@components/ui';
import type { ProductImage } from '@types/database';
import toast from 'react-hot-toast';
import './AdminProductForm.css';

/**
 * Formulário de criação/edição de produto. Quando `productId` está
 * presente na URL (`/admin/produtos/:productId`), carrega os dados
 * existentes para edição; caso contrário, cria um novo produto.
 */
export function AdminProductForm() {
  const { productId } = useParams<{ productId: string }>();
  const isEditing = !!productId && productId !== 'novo';
  const navigate = useNavigate();
  const { categories } = useCategories();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      allow_backorder: false,
      made_to_order: false,
      stock_quantity: 0,
    },
  });

  const currentSlug = watch('slug');

  // Carrega os dados do produto existente para edição.
  useEffect(() => {
    if (!isEditing || !productId) return;

    (async () => {
      const allProducts = await fetchAllProductsForAdmin();
      const product = allProducts.find((p) => p.id === productId);
      if (!product) {
        toast.error('Produto não encontrado.');
        navigate('/admin/produtos');
        return;
      }

      reset({
        name: product.name,
        slug: product.slug,
        description: product.description,
        short_description: product.short_description ?? '',
        category_id: product.category_id ?? '',
        price: centsToBrl(product.price_cents),
        compare_at_price: product.compare_at_cents ? centsToBrl(product.compare_at_cents) : undefined,
        stock_quantity: product.stock_quantity,
        allow_backorder: product.allow_backorder,
        made_to_order: product.made_to_order,
        production_days: product.production_days ?? undefined,
        weight_grams: product.weight_grams,
        height_cm: product.height_cm,
        width_cm: product.width_cm,
        length_cm: product.length_cm,
      });

      const productImages = await fetchProductImages(product.id);
      setImages(productImages);
    })();
  }, [isEditing, productId, reset, navigate]);

  async function onSubmit(values: ProductFormValues) {
    setIsSubmitting(true);
    try {
      const payload = {
        name: values.name,
        slug: values.slug,
        description: values.description,
        short_description: values.short_description || null,
        category_id: values.category_id || null,
        price_cents: brlToCents(values.price),
        compare_at_cents: values.compare_at_price ? brlToCents(values.compare_at_price) : null,
        stock_quantity: values.stock_quantity,
        is_active: true,
        allow_backorder: values.allow_backorder,
        made_to_order: values.made_to_order,
        production_days: values.production_days ?? null,
        weight_grams: values.weight_grams,
        height_cm: values.height_cm,
        width_cm: values.width_cm,
        length_cm: values.length_cm,
      };

      if (isEditing && productId) {
        await updateProduct(productId, payload);
        toast.success('Produto atualizado!');
      } else {
        const created = await createProduct(payload);
        toast.success('Produto criado!');
        navigate(`/admin/produtos/${created.id}`);
        return;
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !productId || !currentSlug) {
      toast.error('Salve o produto antes de adicionar imagens.');
      return;
    }

    setIsUploadingImage(true);
    try {
      const storagePath = await uploadProductImage(currentSlug, file);
      const newImage = await addProductImage(productId, storagePath, images.length);
      setImages((prev) => [...prev, newImage]);
      toast.success('Imagem adicionada!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsUploadingImage(false);
      event.target.value = '';
    }
  }

  async function handleRemoveImage(image: ProductImage) {
    try {
      await deleteProductImage(image.storage_path);
      await removeProductImageRecord(image.id);
      setImages((prev) => prev.filter((img) => img.id !== image.id));
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="admin-product-form">
      <h1>{isEditing ? 'Editar produto' : 'Novo produto'}</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="admin-product-form__grid">
        <Card className="admin-product-form__section">
          <h2>Informações básicas</h2>
          <Input label="Nome do produto" error={errors.name?.message} {...register('name')} />
          <Input
            label="Slug (URL)"
            placeholder="coelhinho-bege"
            hint="Usado na URL do produto. Apenas letras minúsculas, números e hífens."
            error={errors.slug?.message}
            {...register('slug')}
          />
          <Input
            label="Descrição curta"
            error={errors.short_description?.message}
            {...register('short_description')}
          />

          <div className="input-group">
            <label className="input-group__label" htmlFor="description">
              Descrição completa
            </label>
            <textarea
              id="description"
              className="admin-product-form__textarea"
              rows={5}
              {...register('description')}
            />
            {errors.description && <p className="input-group__error">{errors.description.message}</p>}
          </div>

          <div className="input-group">
            <label className="input-group__label" htmlFor="category_id">
              Categoria
            </label>
            <select id="category_id" className="admin-product-form__select" {...register('category_id')}>
              <option value="">Sem categoria</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </Card>

        <Card className="admin-product-form__section">
          <h2>Preço e estoque</h2>
          <div className="admin-product-form__row">
            <Input
              label="Preço (R$)"
              type="number"
              step="0.01"
              error={errors.price?.message}
              {...register('price', { valueAsNumber: true })}
            />
            <Input
              label="Preço comparativo (R$, opcional)"
              type="number"
              step="0.01"
              hint="Mostrado riscado, para indicar desconto"
              error={errors.compare_at_price?.message}
              {...register('compare_at_price', { valueAsNumber: true })}
            />
          </div>

          <Input
            label="Quantidade em estoque"
            type="number"
            error={errors.stock_quantity?.message}
            {...register('stock_quantity', { valueAsNumber: true })}
          />

          <label className="admin-product-form__checkbox">
            <input type="checkbox" {...register('allow_backorder')} />
            Permitir venda mesmo sem estoque (produto sob encomenda)
          </label>

          <label className="admin-product-form__checkbox">
            <input type="checkbox" {...register('made_to_order')} />
            Feito sob encomenda (exibe aviso de prazo de produção)
          </label>

          <Input
            label="Prazo de produção (dias, se sob encomenda)"
            type="number"
            error={errors.production_days?.message}
            {...register('production_days', { valueAsNumber: true })}
          />
        </Card>

        <Card className="admin-product-form__section">
          <h2>Dimensões para cálculo de frete</h2>
          <div className="admin-product-form__row">
            <Input
              label="Peso (g)"
              type="number"
              error={errors.weight_grams?.message}
              {...register('weight_grams', { valueAsNumber: true })}
            />
            <Input
              label="Altura (cm)"
              type="number"
              error={errors.height_cm?.message}
              {...register('height_cm', { valueAsNumber: true })}
            />
            <Input
              label="Largura (cm)"
              type="number"
              error={errors.width_cm?.message}
              {...register('width_cm', { valueAsNumber: true })}
            />
            <Input
              label="Comprimento (cm)"
              type="number"
              error={errors.length_cm?.message}
              {...register('length_cm', { valueAsNumber: true })}
            />
          </div>
        </Card>

        {isEditing && (
          <Card className="admin-product-form__section">
            <h2>Imagens do produto</h2>
            <div className="admin-product-form__images">
              {images.map((image) => (
                <div key={image.id} className="admin-product-form__image-item">
                  <img src={getProductImageUrl(image.storage_path)} alt="" />
                  <button onClick={() => handleRemoveImage(image)} type="button" aria-label="Remover imagem">
                    ✕
                  </button>
                </div>
              ))}
              <label className="admin-product-form__image-upload">
                {isUploadingImage ? '...' : '+ Adicionar'}
                <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
              </label>
            </div>
          </Card>
        )}

        <Button type="submit" size="lg" isLoading={isSubmitting}>
          {isEditing ? 'Salvar alterações' : 'Criar produto'}
        </Button>
      </form>
    </div>
  );
}
