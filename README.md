# FinFlow Pro — MVP para testar no VS Code

Primeira versão executável do backend do FinFlow Pro. Este pacote é uma base de desenvolvimento.

## O que já está incluído
- API NestJS + TypeScript
- PostgreSQL via Docker Compose
- Prisma ORM
- Cadastro e login com JWT
- Contas financeiras manuais
- Cadastro básico de cartões sem número, validade, CVV, senha ou credenciais bancárias
- Lançamento e listagem de receitas, despesas, transferências e compras no crédito
- Valores monetários com `Prisma.Decimal`
- Compras no crédito vinculadas a faturas, sem debitar imediatamente a conta
- Endpoints protegidos por JWT e filtrados pelo usuário autenticado

## Requisitos
- Node.js 20+
- npm
- Docker Desktop (ou PostgreSQL local)

## Como executar
1. Extraia o ZIP e abra a pasta `finflow-pro` no VS Code.
2. Copie `.env.example` para `.env`.
3. Instale dependências:
   ```bash
   npm install
   ```
4. Inicie o PostgreSQL:
   ```bash
   docker compose up -d db
   ```
5. Crie as tabelas e gere o Prisma Client:
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```
6. Inicie a API:
   ```bash
   npm run start:dev
   ```
7. API disponível em `http://localhost:3001`.

## Primeiro uso
- `POST /auth/register` com JSON:
  ```json
  {"name":"Jade","email":"jade@example.com","password":"SenhaLocal123!"}
  ```
- Faça login em `POST /auth/login` com o mesmo e-mail e senha.
- Copie o `accessToken` retornado e use o header:
  `Authorization: Bearer SEU_TOKEN`
- Crie uma conta em `POST /accounts`:
  ```json
  {"name":"Conta principal","type":"CHECKING","initialBalance":"1000.00"}
  ```
- Crie um cartão em `POST /cards`:
  ```json
  {"name":"Cartão pessoal","brand":"visa","creditLimit":"2000.00","closingDay":10,"dueDay":17,"defaultAccountId":"ID_DA_CONTA"}
  ```
- Crie uma compra no crédito em `POST /transactions`:
  ```json
  {"description":"Compra de teste","amount":"120.00","date":"2026-10-20","type":"EXPENSE","paymentMethod":"CREDIT_CARD","creditCardId":"ID_DO_CARTAO","installments":1}
  ```

## Endpoints iniciais
- `POST /auth/register`
- `POST /auth/login`
- `GET /accounts`
- `POST /accounts`
- `GET /cards`
- `POST /cards`
- `GET /transactions`
- `POST /transactions`

## Limitações conhecidas desta primeira entrega
- Ainda não há interface Next.js; este pacote permite validar primeiro a API pelo VS Code, Postman ou Thunder Client.
- O fluxo de pagamento de fatura, edição/estorno, recorrências, metas, investimentos, relatórios e testes automatizados será implementado em etapas posteriores.
- A autenticação JWT é adequada para desenvolvimento, mas faltam controles adicionais de produção, rate limiting, recuperação de senha, política de sessão e revisão de segurança.
- As datas são recebidas como `YYYY-MM-DD` e persistidas como date-only em UTC.
- O limite disponível mostrado pela API ainda não contempla todas as regras possíveis de estorno e autorizações pendentes.

