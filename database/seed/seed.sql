-- ============================================================================
-- Seed: dados de exemplo para desenvolvimento local
-- IMPORTANTE: este arquivo é apenas para ambiente de DESENVOLVIMENTO (Docker
-- local). Não execute em produção sem revisar os dados.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Categorias
-- ----------------------------------------------------------------------------
insert into public.categories (id, name, slug, description) values
  ('11111111-1111-1111-1111-111111111101', 'Animais',        'animais',        'Amigurumis no formato de bichinhos: coelhos, gatos, ursos e mais.'),
  ('11111111-1111-1111-1111-111111111102', 'Personagens',    'personagens',    'Personagens de desenhos, filmes e cultura pop em crochê.'),
  ('11111111-1111-1111-1111-111111111103', 'Chaveiros',      'chaveiros',      'Amigurumis pequenos em formato de chaveiro.'),
  ('11111111-1111-1111-1111-111111111104', 'Sob Encomenda',  'sob-encomenda',  'Peças feitas especialmente para você, sob encomenda.')
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Produtos
-- Observação: storage_path nas imagens deve apontar para arquivos reais
-- enviados ao bucket "product-images" no Supabase Storage. Os caminhos
-- abaixo são placeholders — ajuste após o upload das imagens reais.
-- ----------------------------------------------------------------------------
insert into public.products (
  id, category_id, name, slug, description, short_description,
  price_cents, compare_at_cents, stock_quantity, is_active, allow_backorder,
  weight_grams, height_cm, width_cm, length_cm, made_to_order, production_days
) values
  (
    '22222222-2222-2222-2222-222222222201',
    '11111111-1111-1111-1111-111111111101',
    'Coelhinho Bege',
    'coelhinho-bege',
    'Amigurumi de coelho feito à mão em crochê, com lã antialérgica e enchimento atóxico. Altura aproximada de 20cm. Perfeito para decoração ou como presente carinhoso.',
    'Coelhinho de crochê em tom bege, 20cm.',
    8990, 10990, 5, true, false,
    150, 20, 10, 8, false, null
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111101',
    'Gatinho Cinza Dorminhoco',
    'gatinho-cinza-dorminhoco',
    'Gatinho de crochê na posição dormindo, com detalhes bordados no rosto. Feito com fio 100% antialérgico.',
    'Gatinho cinza em posição de dormir.',
    7990, null, 0, true, true,
    120, 12, 18, 10, true, 7
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111102',
    'Ursinho Astronauta',
    'ursinho-astronauta',
    'Ursinho de crochê vestido de astronauta, com capacete removível em crochê e detalhes em feltro.',
    'Ursinho com traje de astronauta.',
    11990, null, 0, true, false,
    200, 25, 12, 12, false, null
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    '11111111-1111-1111-1111-111111111103',
    'Chaveiro Coraçãozinho',
    'chaveiro-coracaozinho',
    'Mini amigurumi em formato de coração para usar como chaveiro ou pingente de bolsa.',
    'Chaveiro fofo em formato de coração.',
    2990, null, 20, true, false,
    20, 6, 6, 3, false, null
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    '11111111-1111-1111-1111-111111111104',
    'Boneca Personalizada Sob Encomenda',
    'boneca-personalizada-sob-encomenda',
    'Boneca de crochê personalizada com as características que você desejar: cor de cabelo, roupa, acessórios. Converse com a gente pelo chat para detalhes!',
    'Boneca 100% personalizável, feita sob encomenda.',
    15990, null, 0, true, true,
    180, 28, 14, 10, true, 15
  )
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Imagens de exemplo (ajustar storage_path após upload real no Supabase Storage)
-- ----------------------------------------------------------------------------
insert into public.product_images (product_id, storage_path, alt_text, display_order) values
  ('22222222-2222-2222-2222-222222222201', 'products/coelhinho-bege/1.png', 'Coelhinho Bege amigurumi de crochê', 0),
  ('22222222-2222-2222-2222-222222222202', 'products/gatinho-cinza-dorminhoco/1.png', 'Gatinho Cinza Dorminhoco amigurumi', 0),
  ('22222222-2222-2222-2222-222222222203', 'products/ursinho-astronauta/1.png', 'Ursinho Astronauta amigurumi', 0),
  ('22222222-2222-2222-2222-222222222204', 'products/chaveiro-coracaozinho/1.png', 'Chaveiro Coraçãozinho amigurumi', 0),
  ('22222222-2222-2222-2222-222222222205', 'products/boneca-personalizada/1.png', 'Boneca personalizada sob encomenda', 0)
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- NOTA sobre criação do usuário admin:
-- Usuários DEVEM ser criados via Supabase Auth (signUp), nunca inserindo
-- diretamente em auth.users. Após criar a conta normalmente pela tela de
-- cadastro do site, promova para admin executando no SQL Editor do Supabase:
--
--   update public.profiles set role = 'admin' where id = '<uuid-do-usuario>';
--
-- O <uuid-do-usuario> é encontrado em Authentication > Users no painel do
-- Supabase, copiando o campo "User UID" da conta desejada.
-- ----------------------------------------------------------------------------
