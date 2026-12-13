# MyGamesDiary

[Abrir demonstração na Netlify](https://stupendous-bonbon-75b8ce.netlify.app/)

A versão da Netlify usa dados fictícios de exemplo e salva os registros no navegador de quem a acessa.

Diário de jogos do Programa Trilhas. Registra status, progresso, notas e favoritos. A biblioteca tem busca, filtros, destaques e páginas de detalhes. É possível criar listas, vincular o mesmo jogo a várias delas e editar ou excluir cada agrupamento.

## Rodar com a API da aula

1. Inicie a [API do curso](https://github.com/vih0/my-games-diary-api) na porta `3000`, conforme as instruções do repositório.
2. Abra esta pasta no terminal e execute:

```sh
npm ci
npm run dev
```

3. Abra o endereço exibido pelo Vite. O proxy encaminha `/api` à API local. Para usar outra porta, copie `.env.example` para `.env` e ajuste `API_PROXY_TARGET`.

Para explorar o projeto sem iniciar a API, execute `npm run dev:demo`. Esse modo começa com dados fictícios e salva as alterações no navegador. O campo de apelido do perfil também é local.

## Etapas das aulas aplicadas

- **Configuração e biblioteca.** Vite, React, TypeScript e Tailwind. O projeto tipa os status e separa os cards, os destaques e as requisições. As telas exibem estados de carregamento, erro e coleção vazia. [Configuração e componentes](https://plataforma.maisrobotic.com.br/study/course/50/120/phase/822) · [Biblioteca, busca e rotas](https://plataforma.maisrobotic.com.br/study/course/50/120/phase/824)
- **Cadastro, edição e exclusão.** Os formulários usam React Hook Form com validação Zod. O status ajusta o progresso para 0% quando desejado e 100% quando concluído. As ações usam `POST`, `PATCH` e `DELETE` pela API, com confirmação antes da exclusão. [Validação e envio](https://plataforma.maisrobotic.com.br/study/course/50/122/phase/830) · [Proxy e cadastro](https://plataforma.maisrobotic.com.br/study/course/50/122/phase/831)
- **Listas.** Uma lista guarda os vínculos com os jogos. A nota e o progresso vêm da biblioteca, por isso uma edição aparece em todas as listas que incluem o mesmo jogo. [Arquitetura e listas](https://plataforma.maisrobotic.com.br/study/course/50/123/phase/836) · [Detalhes e vínculos](https://plataforma.maisrobotic.com.br/study/course/50/123/phase/838)

`npm run build` valida o TypeScript e gera o projeto. `npm run build:demo` gera a versão com armazenamento local.
