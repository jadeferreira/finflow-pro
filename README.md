# FinFlow Pro

> Clareza para organizar contas, cartões e movimentações financeiras em um só lugar.

## Por que o FinFlow existe

O **FinFlow Pro** nasceu de uma dor pessoal: a dificuldade de acompanhar o dia a dia financeiro sem depender de planilhas soltas ou aplicativos cheios de atrito.

A ideia começou simples — criar um espaço próprio, visual e direto ao ponto para enxergar saldo, receitas, despesas e lançamentos com tranquilidade — e foi evoluindo para se tornar uma plataforma completa de gestão financeira pessoal.

## Status do projeto

> **Em desenvolvimento:** o FinFlow Pro ainda está em construção e novas funcionalidades estão sendo adicionadas gradualmente.

Atualmente, os módulos de **Visão geral** e **Transações** estão em fase de desenvolvimento e ajustes. As demais áreas da plataforma — como contas, cartões, categorias, relatórios e configurações — serão desenvolvidas nas próximas etapas.

## O que ele oferece

- **Visão clara do mês:** acompanhe saldo total, entradas, saídas e resultado do período em um painel limpo.
- **Controle de movimentações:** registre, edite e organize receitas e despesas de forma rápida.
- **Estrutura pensada para crescer:** base preparada para evoluir com contas, cartões, categorias e relatórios.

## Screenshots

Confira algumas telas do FinFlow Pro:

| Autenticação |
|:---:|
| <img src="frontend/docs/screenshots/login.png" alt="Autenticação" width="100%"> 

###

| Visão geral | Transações recentes |
|:---:|:---:|
| <img src="frontend/docs/screenshots/visaogeral.png" alt="Visão geral" width="100%"> | <img src="frontend/docs/screenshots/recentes.png" alt="Transações recentes" width="100%"> |

<!-- ### Visão geral e transações recentes

<p align="center">
  <img src="frontend/docs/screenshots/visaogeral.png" alt="Tela de transações" width="80%" />

  <img src="frontend/docs/screenshots/recentes.png" alt="Visão geral das movimentações recentes" width="80%" />
</p> -->

###

| Transações | Cadastro de transação |
|:---:|:---:|
| <img src="frontend/docs/screenshots/transacoes.png" alt="Tela de transações" width="100%"> | <img src="frontend/docs/screenshots/criartransacao.png" alt="Cadastro de transação" width="100%"> |

<!-- ### Transação e Cadastro de transações

<p align="center">
  <img src="frontend/docs/screenshots/transacoes.png" alt="Tela de criação de transação" width="80%" /> 

  <img src="frontend/docs/screenshots/criartransacao.png" alt="Tela de criação de transação" width="80%" />
</p> -->

## Tecnologias

- **Backend:** NestJS, TypeScript, Prisma ORM e PostgreSQL
- **Frontend:** React, TypeScript, Vite, Tailwind CSS e shadcn/ui

### Pré-requisitos
- Node.js 20+
- npm
- Docker Desktop (ou PostgreSQL local)

### Passo a passo

1. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```

2. **Suba o banco de dados e a API:**
   ```bash
   npm install
   docker compose up -d db
   npx prisma migrate dev
   npx prisma generate
   npm run start:dev
   ```

3. **Inicie o frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Scripts do frontend

- `npm run dev` — inicia o servidor de desenvolvimento
- `npm run lint` — executa a verificação de código (`oxlint`)
- `npm run build` — valida os tipos TypeScript e gera o build de produção
