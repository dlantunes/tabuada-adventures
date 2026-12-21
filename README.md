# Tabuada Adventures v19 — PWA
Jogo educativo em HTML, CSS e JavaScript. Sem dependências externas e sem banco de dados.

## GitHub Pages
Substitua/adicione os arquivos na raiz publicada do repositório (index.html, sw.js, manifest.webmanifest, css/, js/, icons/ e .nojekyll). Não crie uma pasta adicional. Faça commit e aguarde o deploy. Abra https://dlantunes.github.io/tabuada-adventures/ por HTTPS.

## Instalar e jogar offline
1. Abra o endereço com conexão à internet.
2. Toque no botão 📲 na barra superior (ou na tela de orientação). Aguarde "Pronto para jogar offline!".
3. No Android com Chrome, use "Instalar aplicativo" quando disponível, ou o menu do navegador (Instalar app/Adicionar à tela inicial).
4. No iPhone/iPad, abra no Safari, use Compartilhar > Adicionar à Tela de Início (ative Abrir como App da Web, se oferecido) e confirme.
5. Abra o ícone instalado com internet uma vez e verifique novamente que os arquivos estão prontos.
6. Feche o app, ative o modo avião e reabra. Teste uma resposta e confirme o progresso.

A instalação depende do navegador e do sistema; a orientação preferida é horizontal. O modo offline depende da manutenção do cache pelo navegador. Se ele for removido, abra novamente com conexão.

## Progresso
A chave localStorage tabuada-adventures-v1 permanece intacta. A atualização no mesmo endereço e armazenamento preserva perfis, moedas, loja, missões e conquistas. Não existe sincronização entre dispositivos, navegadores ou instalações com armazenamento separado. Alguns sistemas (especialmente iOS/iPadOS) podem conservar dados separados entre o navegador e o app instalado. Não limpe o armazenamento para atualizar.

## Manutenção
sw.js mantém uma lista de arquivos do app e um identificador de cache por versão e escopo. Para cada release seguinte, atualize VERSION e a lista FILES ao adicionar/remover recursos. O novo pacote é armazenado antes de ser ativado; uma atualização disponível pode ser aplicada pelo painel 📲, sem apagar o localStorage. Se quiser reverter após publicar o PWA, não simplesmente remova o service worker: publique um novo worker com versão de cache distinta e os arquivos da release de destino, ou planeje a desativação do worker.

Teste localmente via servidor HTTP em localhost (ex.: python -m http.server 8000). Abrir index.html via file:// não permite registrar service workers.

## Novidades
- v19: PWA instalável; 34 arquivos pré-cacheados; ícone próprio, suporte à tela inicial e modo offline; atualização com cache versionado.
- v18: três missões diárias, 12 conquistas.
- v17: proteção contra toque prolongado.
- v16: loja de personagens e cenários.
- v15: quatro jogos responsivos.
