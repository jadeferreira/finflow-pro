# FinFlow Pro — Frontend

Interface web do **FinFlow Pro**, desenvolvida com React, TypeScript e Vite.

## Tecnologias utilizadas

- **React** — construção da interface.
- **TypeScript** — tipagem estática para maior segurança no código.
- **Vite** — servidor de desenvolvimento e ferramenta de build.
- **Oxlint** — análise estática e verificação de padrões de código.
- **React Router** — gerenciamento de rotas.
- **Axios** — comunicação com a API do backend.
- **Lucide React** — biblioteca de ícones.

## Como executar o projeto

### 1. Instalar as dependências

No terminal, dentro da pasta `frontend`, execute:

```bash
npm install
```

### 2. Configurar as variáveis de ambiente

Crie um arquivo `.env` na pasta `frontend` com a seguinte configuração:

```env
VITE_API_URL=http://localhost:3001
```

Essa variável define o endereço da API do backend durante o desenvolvimento local.

### 3. Iniciar o servidor de desenvolvimento

Execute:

```bash
npm run dev
```

O Vite exibirá no terminal o endereço local para acessar a aplicação, geralmente `http://localhost:5173`.

## Scripts disponíveis

- `npm run dev` — inicia o servidor de desenvolvimento.
- `npm run build` — compila o projeto para produção.
- `npm run lint` — executa as verificações de código configuradas.
- `npm run preview` — permite visualizar localmente a versão compilada.

## Configurações adicionais

### Compilador do React

O React Compiler não está habilitado por padrão neste template, devido ao possível impacto no desempenho durante o desenvolvimento e a compilação.

Para saber como habilitá-lo, consulte a [documentação oficial do React Compiler](https://react.dev/learn/react-compiler/installation).

### Regras do Oxlint

Para projetos destinados à produção, é possível habilitar regras de análise que consideram os tipos do TypeScript, instalando o pacote `oxlint-tsgolint` e ajustando o arquivo `.oxlintrc.json`.

Exemplo de configuração:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": [
      "warn",
      {
        "allowConstantExport": true
      }
    ]
  }
}
```

## Observação

O frontend depende do backend do FinFlow Pro para acessar os dados financeiros. Certifique-se de que a API esteja em execução e que a variável `VITE_API_URL` esteja configurada corretamente.
