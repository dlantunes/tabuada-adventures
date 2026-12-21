TABUADA ADVENTURES — MVP 1.1 (versão 15 responsiva)
==================================================

Versão publicada em 21/12/2026.
Inclui Trilha, Plataforma, Escape Room e Labirinto.

EXECUÇÃO LOCAL
1. Extraia todos os arquivos do ZIP.
2. Abra a pasta no VS Code e utilize a extensão Live Server,
   ou abra o terminal na pasta que contém index.html e execute:
      python -m http.server 8000
   No Windows, se necessário: py -m http.server 8000
3. Abra http://localhost:8000 no navegador.

O projeto usa ES Modules: não abra index.html por duplo clique.
Não é necessário npm, banco de dados nem internet.

MODO HORIZONTAL
Em celulares e tablets, o modo compacto é ativado automaticamente.
Gire o dispositivo para a horizontal. O cronômetro é pausado
quando a orientação vertical exige a rotação.
No computador, use o botão de tela cheia (entre Meu progresso e Som).
O suporte à tela cheia nativa varia de acordo com o navegador.
O modo compacto foi conferido em telas simuladas de 667x300,
844x390 e 1024x600 pixels.

ÁUDIO
Todos os efeitos e a trilha adaptativa são sintetizados em JavaScript,
usando a Web Audio API (js/core/audio.js), sem MP3 externos.
Interaja com o jogo para ativar os sons; ajuste os volumes no botão Som.

ARMAZENAMENTO
Perfis, progresso e preferências são salvos no localStorage.
O progresso do endereço hospedado não é transferido automaticamente
para localhost.

ARQUIVOS
index.html: interface
css/style.css: estilos e animações
css/landscape.css: layout horizontal responsivo
js/app.js: aplicação principal
js/core/: matemática, armazenamento, áudio e orientação
js/games/: motores e controles dos quatro jogos

Código da aplicação copiado sem alterações da versão publicada.
O ZIP de backup da versão 14 permanece separado.
