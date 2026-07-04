# 🧶 Booguru — Loja Virtual de Amigurumis

Aplicação web completa para a Booguru, loja de amigurumis (bonecos de crochê) feitos à mão em Campina
Grande, PB. Catálogo, carrinho, checkout com cálculo de frete e pagamento online, painel
administrativo e chat de suporte em tempo real.

## Stack tecnológica

| Camada | Tecnologia |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Estilização | CSS puro com design tokens (sem framework de UI) |
| Backend | Supabase (PostgreSQL + Auth + Storage + Realtime + Edge Functions) |
| Pagamentos | PagBank (PagSeguro) — cartão, PIX e boleto |
| Frete | Melhor Envio (agrega Correios e transportadoras) |
| Deploy frontend | Vercel |
| Testes | Vitest + Testing Library |
| Qualidade de código | ESLint + Prettier |
| Ambiente local | Docker + Docker Compose |

## Estrutura do repositório

```
booguru/
├── frontend/                    # Aplicação React (Vite)
│   ├── src/
│   │   ├── components/          # ui/ layout/ chat/ product/ checkout/
│   │   ├── pages/                # Uma pasta por página/fluxo
│   │   ├── contexts/              # AuthContext, CartContext, ChatWindowsContext
│   │   ├── services/               # Toda comunicação com o Supabase
│   │   ├── hooks/                   # Hooks customizados de dados
│   │   ├── types/                    # Tipos TypeScript (espelham o banco)
│   │   ├── utils/                     # Validadores, formatadores, schemas Zod
│   │   └── lib/                        # Cliente Supabase, helpers de Storage
│   └── tests/                   # Testes unitários (Vitest)
│
├── database/
│   ├── migrations/              # SQL versionado, aplicado em ordem (0001, 0002...)
│   └── seed/                    # Dados de exemplo para desenvolvimento
│
├── supabase/
│   ├── config.toml               # Configuração do Supabase CLI
│   └── functions/                # Edge Functions (Deno)
│       ├── calculate-shipping/   # Integração com Melhor Envio
│       ├── pagbank-create-order/ # Integração com PagBank
│       └── pagbank-webhook/      # Recebe notificações assíncronas do PagBank
│
├── docker/                      # Configs auxiliares do docker-compose
├── docker-compose.yml            # Sobe TUDO com 1 comando
└── docs/
    └── PRODUCTION_SETUP.md       # Checklist completo para ir para produção
```

## Rodando localmente (sem instalar nada além do Docker)

Pré-requisito único: [Docker](https://www.docker.com/products/docker-desktop/) e Docker Compose
instalados.

```bash
# 1. Clone o repositório
git clone <url-do-repositorio>
cd booguru

# 2. Copie o arquivo de variáveis de ambiente local
cp .env.example .env

# 3. Suba tudo (banco, API do Supabase, frontend) com um único comando
docker compose up
```

Após subir, acesse:

- **Frontend**: http://localhost:5173
- **Supabase Studio** (interface visual do banco): http://localhost:54323
- **API REST gerada automaticamente**: http://localhost:54321
- **Inbucket** (captura e-mails de confirmação/redefinição de senha em dev): http://localhost:54324

Na primeira execução, o Postgres aplica automaticamente todas as migrations de
`database/migrations/` e os dados de exemplo de `database/seed/`.

### Criando o primeiro usuário administrador localmente

1. Acesse http://localhost:5173/cadastrar e crie uma conta normalmente.
2. Abra o Supabase Studio (http://localhost:54323) → **Table Editor** → tabela `profiles`.
3. Encontre a linha do seu usuário e altere a coluna `role` de `customer` para `admin`.
4. Atualize a página — você verá o link "Painel admin" no menu.

### Rodando os testes

```bash
cd frontend
docker compose run --rm frontend npm run test:coverage
```

Ou, se preferir instalar o Node.js localmente (não obrigatório):

```bash
cd frontend
npm install
npm run lint        # ESLint
npm run type-check  # TypeScript
npm run test        # Vitest
npm run test:coverage
```

## Indo para produção

Rodar localmente não exige nenhuma chave real — tudo funciona com placeholders. Para publicar o site
de verdade (frontend na Vercel, banco no Supabase hospedado, pagamentos reais via PagBank e frete
real via Melhor Envio), siga o guia completo e detalhado em:

📄 **[docs/PRODUCTION_SETUP.md](./docs/PRODUCTION_SETUP.md)**

Esse documento lista exatamente quais chaves/tokens você precisa, onde encontrar cada uma dentro do
painel do Supabase e do PagBank, e quais configurações ativar em cada serviço.

## Decisões de arquitetura relevantes

- **Sem backend Node próprio**: toda a lógica de servidor vive em **Edge Functions** do Supabase
  (Deno) ou em **funções SQL/RPC** dentro do próprio Postgres (ex: `create_order_from_cart`, que
  valida estoque e cria o pedido de forma atômica). Isso elimina a necessidade de hospedar e manter
  uma API separada.
- **Preços em centavos**: todos os valores monetários são `integer` em centavos no banco e no
  TypeScript, convertidos para Reais apenas na exibição — evita bugs de arredondamento com
  ponto flutuante.
- **RLS como camada de segurança real, não só de conveniência**: além das policies básicas de
  "dono vê os próprios dados", várias tabelas têm *triggers* adicionais que impedem que um usuário
  altere campos sensíveis da própria linha (ex: um cliente não pode promover a si mesmo a admin, ou
  alterar o valor total do próprio pedido). Pedidos e itens de pedido só podem ser criados pela
  função RPC `security definer`, nunca via INSERT direto do cliente.
- **Carrinho híbrido**: visitantes não autenticados têm o carrinho guardado em `localStorage`; ao
  fazer login, o carrinho é automaticamente migrado para a tabela `cart_items` no banco.
- **Produto esgotado nunca desaparece**: em vez de um campo booleano simples, a disponibilidade de
  compra é calculada (`stock_quantity > 0 OR allow_backorder`) na view `catalog_products` — um
  produto esgotado continua no catálogo, só perde o botão de comprar.
