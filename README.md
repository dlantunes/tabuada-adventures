# Tabuada Adventures — versão 18
Jogo educativo de multiplicação em HTML, CSS e JavaScript, sem banco de dados ou dependências externas.

## Jogar
- Trilha da Tabuada: lance o dado e responda antes de 10 segundos.
- Plataforma: mova o personagem e encontre a resposta correta.
- Escape Room: resolva multiplicações para abrir as salas.
- Labirinto: encontre a resposta correta antes que o tempo se esgote.
- Loja: use moedas do jogo para desbloquear personagens e cenários.
- Missões e conquistas: complete desafios diários e colecione medalhas.

## Publicar no GitHub Pages
1. Extraia o ZIP. O arquivo index.html deve ficar na raiz da pasta que o GitHub Pages serve, junto às pastas css e js.
2. Atualize os arquivos do repositório, mantendo os caminhos relativos. Não coloque uma pasta intermediária entre o index.html e a raiz publicada.
3. Faça o commit e aguarde o GitHub Pages concluir o deploy.
4. Acesse https://dlantunes.github.io/tabuada-adventures/ e recarregue a página.

Não é necessário npm, build, servidor de aplicação ou banco de dados. Para testes locais, use um servidor HTTP estático (por exemplo, uma extensão Live Server ou python -m http.server 8000) e abra o endereço local servido.

O progresso é armazenado localmente por perfil, na chave tabuada-adventures-v1. A atualização preserva os dados existentes no mesmo navegador e origem, desde que o armazenamento local não tenha sido limpo. Os dados não são sincronizados entre dispositivos. As músicas e os efeitos são sintetizados em JavaScript pelo Web Audio API; não há arquivos de áudio externos.
