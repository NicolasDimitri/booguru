# 📋 Checklist completo para colocar a Booguru em produção

Este documento lista **tudo** que você precisa providenciar para a loja funcionar de verdade (com
pagamentos e frete reais), e exatamente onde encontrar cada informação.

> ⚠️ **Antes de mais nada**: o código já usa o CEP `58407-270` para a Rua Pedro da Costa Agra, José
> Pinheiro, Campina Grande - PB (confirmado via busca em bases de CEP públicas). Essa rua tem
> trechos com mais de um CEP possível dependendo da numeração — antes do lançamento, confirme pelo
> site oficial dos Correios (https://buscacepinter.correios.com.br) que `58407-270` é exatamente o
> CEP do número 296, e corrija em `supabase/functions/_shared/types.ts` caso seja diferente, já que
> ele é a origem de todo cálculo de frete.

---

## 1. Supabase (banco de dados + autenticação + storage)

### 1.1 Criar o projeto

1. Acesse [supabase.com](https://supabase.com) e crie uma conta (ou faça login).
2. Clique em **New Project**.
3. Escolha um nome (ex: `booguru`), uma senha forte para o banco (guarde-a) e a região mais próxima
   do Brasil disponível (geralmente `South America (São Paulo)`).
4. Aguarde a criação do projeto (leva 1-2 minutos).

### 1.2 Onde encontrar cada chave

Acesse **Project Settings** (ícone de engrenagem) → **API**:

| Variável de ambiente | Onde está no painel |
|---|---|
| `VITE_SUPABASE_URL` | Campo **Project URL** |
| `VITE_SUPABASE_ANON_KEY` | Em **Project API keys**, a chave marcada **anon / public** |
| `SUPABASE_SERVICE_ROLE_KEY` | Em **Project API keys**, a chave marcada **service_role** (⚠️ secreta — nunca no frontend) |

Em **Project Settings** → **Database** → **Database password**, você encontra/redefine a senha do
Postgres (usada se precisar conectar com um cliente SQL externo, como o DBeaver ou `psql`).

### 1.3 Aplicar as migrations no projeto remoto

Você tem duas opções:

**Opção A — via Supabase CLI (recomendado)**

```bash
npm install -g supabase
supabase login
supabase link --project-ref <ref-do-seu-projeto>   # o ref aparece na URL do painel
supabase db push                                     # aplica todas as migrations de database/migrations
```

**Opção B — manualmente pelo SQL Editor**

1. No painel do Supabase, vá em **SQL Editor**.
2. Abra cada arquivo de `database/migrations/` **na ordem numérica** (0001, 0002, 0003...) e cole o
   conteúdo, executando um por vez.
3. Depois, opcionalmente, rode `database/seed/seed.sql` se quiser os produtos de exemplo (ajuste os
   dados antes, ou pule este arquivo e cadastre seus produtos reais pelo painel admin do site).

### 1.4 Configurações obrigatórias no painel

- **Authentication → URL Configuration**:
  - **Site URL**: `https://seu-dominio-na-vercel.vercel.app` (ou seu domínio próprio, se já tiver)
  - **Redirect URLs**: adicione `https://seu-dominio-na-vercel.vercel.app/**`
- **Authentication → Providers → Email**: deixe habilitado. Para simplificar o primeiro lançamento,
  você pode desabilitar "Confirm email" (em **Authentication → Sign In / Providers → Email**,
  desmarque a confirmação) — assim os clientes não precisam clicar em link de e-mail para começar a
  comprar. Avalie o trade-off de segurança/spam antes de decidir.
- **Database → Extensions**: confirme que `uuid-ossp` e `pgcrypto` estão habilitadas (a migration
  0001 já tenta habilitá-las automaticamente).
- **Realtime**: as tabelas `chat_messages` e `chat_rooms` já são adicionadas à publicação
  `supabase_realtime` pela migration 0004 — não precisa de ação manual aqui.

### 1.5 Subindo as imagens dos produtos para o Storage

O bucket `product-images` já é criado automaticamente pela migration 0005, como público para leitura
e restrito a admins para escrita.

**Forma recomendada — pelo próprio site**: depois de fazer login como admin, vá em **Painel
administrativo → Produtos → [abra um produto existente] → Imagens do produto** e clique em **+
Adicionar**. O upload já salva o arquivo no bucket certo e cria o registro em `product_images`
automaticamente — é a forma mais simples e não exige tocar no painel do Supabase.

**Forma alternativa — direto pelo painel do Supabase** (útil para subir várias imagens de uma vez
antes de cadastrar os produtos):

1. No painel do Supabase, vá em **Storage** → bucket **product-images**.
2. Clique em **Create folder** e crie uma pasta com o slug do produto, ex: `products/coelhinho-bege`.
3. Dentro da pasta, clique em **Upload file** e envie a imagem (ex: `1.png`).
4. Copie o **caminho relativo** do arquivo, que será algo como
   `products/coelhinho-bege/1.png` (sem a URL completa, sem o nome do bucket).
5. No SQL Editor (ou no painel admin do site, futuramente), insira esse caminho na coluna
   `storage_path` da tabela `product_images`, associado ao `product_id` correto:

   ```sql
   insert into product_images (product_id, storage_path, display_order)
   values ('uuid-do-produto-aqui', 'products/coelhinho-bege/1.png', 0);
   ```

**Como o código resgata essas imagens**: a função `getProductImageUrl()` em
`frontend/src/lib/storage.ts` recebe esse `storage_path` e monta a URL pública completa via
`supabase.storage.from('product-images').getPublicUrl(path)` — não é necessário guardar a URL
completa no banco, só o caminho relativo. Isso significa que, se você migrar de projeto Supabase ou
mudar de domínio, as imagens continuam funcionando sem precisar atualizar o banco.

---

## 2. Melhor Envio (cálculo de frete)

### 2.1 Criar a conta

1. Acesse [melhorenvio.com.br](https://melhorenvio.com.br) e crie uma conta gratuita.
2. Cadastre o endereço de origem da loja (Rua Pedro da Costa Agra, 296, José Pinheiro, Campina
   Grande - PB) em **Configurações → Remetentes**.

### 2.2 Gerar o token de API

1. No painel, vá em **Integrações** (geralmente em configurações da conta) → **Gerar token de
   API/Aplicação**.
2. Dê um nome ao token (ex: "Booguru produção") e copie o valor gerado — ele só é exibido uma vez.
3. Esse valor vai na variável `MELHOR_ENVIO_TOKEN`.

### 2.3 Ambiente sandbox vs produção

- Para testar sem custos reais, use [sandbox.melhorenvio.com.br](https://sandbox.melhorenvio.com.br)
  para criar uma conta de teste separada e gerar um token de sandbox. Defina
  `MELHOR_ENVIO_ENV=sandbox`.
- Quando estiver pronto para cobrar frete real dos clientes, gere o token na conta de produção
  (melhorenvio.com.br, sem "sandbox") e defina `MELHOR_ENVIO_ENV=production`.

### 2.4 Onde configurar essas variáveis

Essas chaves vão nas **secrets das Edge Functions do Supabase**, não no frontend:

```bash
supabase secrets set MELHOR_ENVIO_TOKEN=seu_token_aqui
supabase secrets set MELHOR_ENVIO_ENV=production
```

Ou, pelo painel: **Project Settings → Edge Functions → Secrets** (ou **Manage secrets**, dependendo
da versão da interface) → adicionar cada variável manualmente.

---

## 3. PagBank / PagSeguro (pagamentos)

### 3.1 Criar a conta de vendedor

1. Acesse [pagseguro.uol.com.br](https://pagseguro.uol.com.br) e crie uma conta (PF ou PJ).
2. Complete a verificação de identidade solicitada pelo PagBank (necessária antes de receber
   pagamentos reais).

### 3.2 Acessar o painel de desenvolvedor

1. Acesse [developer.pagbank.com.br](https://developer.pagbank.com.br) e faça login com a mesma
   conta do PagSeguro.
2. No **Dashboard**, vá em **Minha Conta** (ou **Integrações**, dependendo do menu atual) →
   **Token de Segurança / Token de Integração**.
3. Copie o token — ele vai na variável `PAGBANK_TOKEN`.

### 3.3 Variáveis necessárias

| Variável | Onde encontrar |
|---|---|
| `PAGBANK_TOKEN` | developer.pagbank.com.br → Token de integração |
| `PAGBANK_EMAIL` | O e-mail da sua conta PagSeguro/PagBank |
| `PAGBANK_PUBLIC_KEY` | Painel de desenvolvedor → API Keys (usada se você adotar tokenização de cartão no frontend no futuro) |
| `VITE_PAGBANK_ENV` | `sandbox` para testes, `production` para cobranças reais |

### 3.4 Ambiente de testes (sandbox)

1. Acesse [sandbox.pagseguro.uol.com.br](https://sandbox.pagseguro.uol.com.br) e crie uma conta de
   teste separada (não precisa ser a mesma conta real).
2. Gere um token de sandbox no mesmo menu de integrações.
3. Use cartões de teste fornecidos na documentação oficial
   (https://developer.pagbank.com.br/docs/cartoes-de-teste) para simular aprovação/recusa sem
   movimentar dinheiro real.

### 3.5 Configurando o webhook de notificações

O PagBank notifica sua aplicação de forma assíncrona quando o status de um pagamento muda (ex:
boleto compensado, PIX confirmado depois do cliente sair da tela). Isso é tratado pela Edge Function
`pagbank-webhook`.

1. Primeiro, faça o deploy dessa função (ver seção 5 abaixo) para obter sua URL pública, algo como:
   `https://SEU_PROJETO.supabase.co/functions/v1/pagbank-webhook`
2. No painel do PagBank, vá em **Minha Conta → Integrações → Notificações** (o nome exato do menu
   pode variar) e cole essa URL no campo de **URL de notificação / Webhook**.
3. Salve. A partir daí, toda mudança de status de pagamento chega automaticamente nessa função, que
   atualiza as tabelas `payments` e `orders`.

### 3.6 Segurança do webhook (recomendado antes de produção)

A Edge Function `pagbank-webhook` atualmente aceita qualquer requisição POST sem validar se ela
realmente veio do PagBank. Antes de divulgar a loja, é recomendável implementar a validação de
assinatura/autenticidade do webhook conforme a documentação oficial do PagBank
(https://developer.pagbank.com.br/docs/notificacoes), para impedir que alguém forje uma notificação
falsa de "pagamento aprovado". Esse ponto está marcado com um comentário `TODO` no arquivo
`supabase/functions/pagbank-webhook/index.ts`.

### 3.7 Indo para produção de fato

Quando estiver pronto para cobrar pagamentos reais:

1. Gere um novo token na conta de produção (não a de sandbox) em developer.pagbank.com.br.
2. Atualize as secrets do Supabase com o token de produção e `VITE_PAGBANK_ENV=production`.
3. Atualize a URL de webhook para apontar para o ambiente de produção, se for diferente.
4. Faça uma compra de teste de valor baixo (ex: R$ 1,00, criando um produto temporário) para
   confirmar que todo o fluxo — checkout, cobrança, webhook, atualização de status — está
   funcionando de ponta a ponta antes de anunciar a loja.

---

## 4. Vercel (deploy do frontend)

1. Acesse [vercel.com](https://vercel.com) e conecte sua conta ao GitHub (ou GitLab/Bitbucket).
2. Clique em **Add New → Project** e selecione o repositório da Booguru.
3. Em **Root Directory**, selecione a pasta `frontend` (importante — o projeto é um monorepo).
4. O **Framework Preset** deve ser detectado automaticamente como **Vite**. Caso não seja:
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. Em **Environment Variables**, adicione:
   - `VITE_SUPABASE_URL` → a Project URL do seu Supabase (produção, não localhost)
   - `VITE_SUPABASE_ANON_KEY` → a anon key do seu Supabase (produção)
6. Clique em **Deploy**.

Depois do primeiro deploy, copie a URL gerada (ex: `https://booguru.vercel.app`) e volte ao painel do
Supabase para atualizar **Authentication → URL Configuration** com essa URL real (passo 1.4 acima) —
sem isso, o login/cadastro vai falhar em produção por bloqueio de redirect.

---

## 5. Deploy das Edge Functions

As Edge Functions (`calculate-shipping`, `pagbank-create-order`, `pagbank-webhook`) precisam ser
publicadas separadamente — elas não fazem parte do build da Vercel.

```bash
# Login e vínculo com o projeto (uma vez só)
supabase login
supabase link --project-ref <ref-do-seu-projeto>

# Configurar todas as secrets de uma vez (ajuste os valores reais)
supabase secrets set MELHOR_ENVIO_TOKEN=xxx MELHOR_ENVIO_ENV=production
supabase secrets set PAGBANK_TOKEN=xxx PAGBANK_EMAIL=contato@booguru.com.br VITE_PAGBANK_ENV=production

# Publicar as três funções
supabase functions deploy calculate-shipping
supabase functions deploy pagbank-create-order
supabase functions deploy pagbank-webhook
```

`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são injetadas automaticamente pelo Supabase nas Edge
Functions publicadas — você não precisa (e não deve) defini-las manualmente como secret.

---

## 6. Checklist resumido — variáveis de ambiente

### Frontend (Vercel → Environment Variables)
- [ ] `VITE_SUPABASE_URL`
- [ ] `VITE_SUPABASE_ANON_KEY`

### Edge Functions (Supabase → secrets)
- [ ] `MELHOR_ENVIO_TOKEN`
- [ ] `MELHOR_ENVIO_ENV` (`sandbox` ou `production`)
- [ ] `PAGBANK_TOKEN`
- [ ] `PAGBANK_EMAIL`
- [ ] `PAGBANK_PUBLIC_KEY`
- [ ] `VITE_PAGBANK_ENV` (`sandbox` ou `production`)

### Configurações manuais nos painéis
- [ ] Supabase: Site URL e Redirect URLs apontando para o domínio real da Vercel
- [ ] Supabase: migrations aplicadas (`supabase db push` ou via SQL Editor)
- [ ] Supabase: primeiro usuário promovido a `admin` manualmente na tabela `profiles`
- [ ] Melhor Envio: endereço de origem cadastrado e confirmado (CEP correto!)
- [ ] PagBank: conta verificada, webhook configurado apontando para a Edge Function
- [ ] Vercel: deploy feito com Root Directory = `frontend`

---

## 7. Dúvidas frequentes

**"Posso usar o site sem configurar pagamento/frete reais?"**
Sim — com `MELHOR_ENVIO_ENV=sandbox` e `VITE_PAGBANK_ENV=sandbox`, todo o fluxo funciona de ponta a
ponta, só que sem cobrar ninguém de verdade. Ótimo para testar antes do lançamento oficial.

**"E se eu não confirmar o CEP de origem antes de lançar?"**
O cálculo de frete vai falhar ou retornar valores incorretos. É o único dado "hardcoded" crítico do
sistema — confirme antes de divulgar a loja.

**"Preciso reaplicar as migrations toda vez que mudar algo?"**
Não — migrations são aplicadas uma vez e o schema permanece. Se você precisar alterar a estrutura do
banco depois, crie um novo arquivo `0007_nome_da_mudanca.sql` em `database/migrations/` e aplique
apenas esse novo arquivo (via `supabase db push` ou SQL Editor).
