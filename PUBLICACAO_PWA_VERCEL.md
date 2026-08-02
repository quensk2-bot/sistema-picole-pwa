# Publicacao gratuita como PWA (Vercel)

## 1. Preparacao
- Projeto estatico (HTML, CSS, JS) sem banco.
- Dados continuam no `localStorage` do navegador do usuario.
- PWA usa `manifest.json` e `service-worker.js`.

## 2. Publicar no Vercel
1. Crie conta em https://vercel.com.
2. Clique em `Add New...` -> `Project`.
3. Importe o repositorio com este projeto.
4. Framework Preset: `Other`.
5. Build Command: vazio.
6. Output Directory: vazio.
7. Deploy.

URL esperada apos publicar:
- `https://NOME-DO-PROJETO.vercel.app`

## 3. Instalar no Android
1. Abra a URL HTTPS no Chrome do Android.
2. Use o botao `Instalar aplicativo` (quando exibido).
3. Se o botao nao aparecer, menu do Chrome -> `Instalar app` ou `Adicionar a tela inicial`.
4. Abra o app instalado pela tela inicial.

## 4. Testar offline (obrigatorio)
1. Abra o app publicado uma vez com internet.
2. Navegue por algumas telas para preencher cache.
3. Feche o navegador/app.
4. Ative modo aviao.
5. Abra o app novamente pela tela inicial.
6. Confirme que abre e funciona sem internet.

## 5. Atualizar novas versoes
1. Altere arquivos do projeto.
2. Atualize `CACHE_VERSION` em `service-worker.js` (ex.: `picole-cache-v5`).
3. Faça novo deploy no Vercel.
4. Abra o app publicado; quando houver update, use `Atualizar agora`.
5. Reabra o app para carregar a nova versao.

## 6. Observacoes importantes
- Cada navegador/aparelho tem seu proprio `localStorage`.
- Sem login/sincronizacao: os dados nao sao compartilhados entre celulares automaticamente.
- O app nao depende do computador ligado apos publicado no Vercel.
