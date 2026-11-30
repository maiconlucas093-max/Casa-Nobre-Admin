# Casa Nobre — Painel Administrativo

Painel responsivo em HTML, CSS e JavaScript puro, preparado para Supabase e edição pelo SPCK Editor.

## O que já está incluído
- Login com Supabase Auth.
- Dashboard com indicadores.
- Cadastro, edição, busca e exclusão de produtos.
- Nome, marca, categoria, preço, descrição, palavras-chave e status.
- Upload de imagem para o Supabase Storage ou URL pública de imagem.
- Campo obrigatório para link de afiliado do Mercado Livre.
- Categorias com ativação/desativação.
- Layout adaptado para celular.

## 1. Criar o repositório
Crie um repositório novo no GitHub chamado `Casa-Nobre-Admin` e envie todos os arquivos desta pasta para a raiz do repositório. Depois, clone esse repositório no SPCK Editor.

## 2. Configurar o Supabase
Use um projeto Supabase exclusivo da Casa Nobre. Não reutilize as tabelas da Drogaria Rede Mais nem do PROSPERA.

1. No Supabase, abra o SQL Editor.
2. Execute o arquivo `sql/estrutura-casa-nobre.sql`.
3. Em Authentication > Users, crie o usuário administrador com e-mail e senha.
4. Em Project Settings > API, copie a Project URL e a chave publicável (anon/public).
5. Cole os dois valores em `js/config.js`.

**Nunca coloque a chave `service_role` no JavaScript do navegador.** A chave publicável é apropriada para o cliente quando as políticas RLS estão configuradas.

## 3. Publicar e testar
- Abra `index.html` em um servidor local ou publique pelo GitHub Pages.
- Entre com o usuário criado no Supabase Auth.
- Cadastre categorias e produtos.
- No campo de afiliado, cole o link completo gerado pelo seu programa de afiliados do Mercado Livre.

## 4. Integração com a loja pública
O painel salva `name`, `brand`, `category`, `price`, `active`, `affiliate_url`, `image_url`, `description` e `keywords` na tabela `products`.
A loja Casa Nobre deverá consultar os produtos ativos e usar `affiliate_url` no botão de saída para o Mercado Livre. O painel já grava esse campo, mas a loja pública precisa ser adaptada para lê-lo e exibir o botão.

## Observações
- Este ZIP é a base do painel; ainda não foi conectado ao seu projeto Supabase porque as credenciais do projeto exclusivo precisam ser configuradas por você.
- O cadastro de produto exige link válido HTTPS do domínio Mercado Livre/MercadoLibre.
- Preço e disponibilidade devem ser conferidos no Mercado Livre. O preço cadastrado é informativo e pode ficar desatualizado.
- O sistema não cria links afiliados automaticamente: você deve colar seu link rastreável.
