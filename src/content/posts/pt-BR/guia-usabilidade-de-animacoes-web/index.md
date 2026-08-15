---
id: guide-web-animations-usability
title: "Animações web: um guia para não enlouquecer seus usuários"
description: "Animação é a coisa mais fácil de exagerar numa página, e a mais difícil de perceber que você exagerou. O que eu aprendi sobre movimento, performance e acessibilidade depois de publicar uma animação de hero que piorou o meu próprio site."
date: "2024-01-17"
tags:
  - UX
  - Web
  - Animações
  - Performance
thumbnail:
  src: ./thumbnail.png
  alt: Arte em pixel de um homem de expressão chocada, cabelo bagunçado, roupa casual, cercado por uma espiral de janelas de site, como se estivesse com vertigem
---

Ninguém nunca saiu de um site porque um fade foi sutil demais. As pessoas saem porque a página engasga, porque rolar parou de fazer o que rolar faz, ou porque alguma coisa deslizou na frente do parágrafo que elas estavam lendo pela terceira vez.

Animação é a coisa mais fácil de exagerar numa página, e a mais difícil de perceber que você exagerou. Uma boa é genuinamente satisfatória, ali perto de [zerar o Tetris](https://www.nytimes.com/2024/01/03/arts/tetris-beat-blue-scuti.html). Seis boas disparando ao mesmo tempo é um site em que ninguém quer ficar.

Eu sei, porque eu publiquei esse site. Este aqui, inclusive.

## A animação de hero travada que eu publiquei

A primeira versão deste site abria com uma animação escalonada no carregamento. Elementos deslizando, crescendo, se mexendo. Eu achei um toque legal, até ver num celular mediano e começar a perguntar por que estava tão lenta. Por que tão irregular. Por que tão... _travada_.

Uma animação travada é a que não segura um framerate estável, então ela engasga em vez de se mover. Em geral está pedindo mais trabalho do que o aparelho consegue terminar nos poucos milissegundos entre um quadro e outro: imagens em alta resolução, um `filter: blur()` pesado, paths de SVG intricados, simulações de física.

![Arte digital em pixel de um personagem de desenho numa tartaruga fatigada, analogia a um site, com várias caixas pesadas no casco, no meio de uma multidão, ambiente digital vibrante](./slow-hero.png)

Esse era exatamente o meu problema. Demais, tudo de uma vez, e a coisa que eu construí para puxar as pessoas estava empurrando elas para fora.

O que dói mais num hero do que em qualquer outro lugar, porque é a primeira coisa que qualquer um vê. Um lento não só fica feio: custa leitores antes de elas terem lido uma palavra[^1].

- Otimize o tamanho das imagens, e baixe a resolução onde der.
- Evite animar propriedades que fazem o browser refazer layout ou paint: `top`, `left`, `bottom`, `right`, `width`, `height`, `filter`. Use `transform` e `opacity`.
- Construa algo que funcione num aparelho lento primeiro, e só então ponha movimento por cima.
- Teste no hardware dos outros e em conexões mais lentas, não só na máquina em que você construiu.
- Quando alguma coisa parecer travada, não ignore. Abre a aba Performance do DevTools e descobre o que está custando. Vinte minutos ali ensinam bastante.

Movimento pesado também é um problema de acessibilidade, não só de performance. Tem gente que acha genuinamente desagradável, não só chato[^2], e tem muita gente em hardware em que uma animação pesada não degrada a experiência: ela tira.

## Movimento é um problema de acessibilidade

Acessibilidade é mencionada bem mais vezes do que é construída. Isso está melhorando, e mais designers e desenvolvedores pensam nisso desde o começo, mas ainda é fácil achar sites que erram o básico quando o assunto é movimento.

Começa pelo mais básico: se alguém disse ao sistema operacional que quer menos movimento, acredite. Essa preferência chega até você como `prefers-reduced-motion`, e respeitar custa uma media query.

Os efeitos dos quais isso protege as pessoas não são leves. Distúrbios vestibulares, que afetam o ouvido interno e o cérebro, podem transformar movimento na tela em tontura, náusea e desorientação de verdade. Animação também pode disparar epilepsia fotossensível.

E não é só sobre evitar dano. É a diferença entre um site em que **_todo mundo_** consegue se mover com conforto e um que, quieto, manda gente embora.

## Deixa o scroll em paz

Scroll hijacking é quando um site sobrescreve a rolagem normal do browser. Um scroll para baixo empurra um elemento em vez de subir o conteúdo, por exemplo, ou uma página que deveria ir na vertical começa a ir na horizontal.

Irrita porque rolar é a única interação que todo mundo já aprendeu. As pessoas esperam um grau de controle e previsibilidade, e tirar isso desorienta. Imagina um livro em que virar a página às vezes te leva três páginas para trás e às vezes pula um capítulo.

É um problema real de usabilidade também, não só uma reclamação estética. Tecnologias assistivas se apoiam num comportamento de rolagem previsível para atravessar a página, então sobrescrever isso deixa o site mais difícil exatamente para quem já tem mais dificuldade.

![Ilustração em pixel de um homem tonto, com espirais nos olhos, cercado por janelas de site flutuando num arranjo caótico. Fundo de ciberespaço digital, azuis e verdes vibrantes, luz saindo das janelas e criando sombras](./dizzy-man.png)

Nada disso tira animação baseada em scroll da mesa. Só significa usar onde ela paga o lugar:

- **Deixa a pessoa no controle**: efeitos guiados por scroll não deveriam pegar o volante. Dá para atravessar a página com liberdade e previsibilidade.
- **Testa largo**: rolar muda de aparelho para aparelho, de browser para browser, de input para input. Experimenta trackpad, rodinha do mouse e celular.
- **Oferece uma saída**: se você constrói alguma coisa incomum, deixa um caminho de volta para a rolagem comum.

## Animações deveriam fazer um trabalho

As animações que valem a pena guardar são as que estão trabalhando. Elas apontam o que acabou de mudar, mostram de onde alguma coisa veio ou para onde foi, justificam uma espera, ou tornam um fluxo complicado mais fácil de seguir.

Eu acho que animação na web tem mais a ver com jogo do que com filme. No filme a timeline corre quer você queira ou não. Na web a pessoa está no controle, escolhendo para onde ir e o que pular, e o site tem que responder a isso.

Então uma animação não é uma sequência que você toca _em_ alguém. É uma resposta. Um botão que reage ao hover, um menu que desliza a partir do botão que o abriu: isso funciona porque está amarrado a alguma coisa que a pessoa acabou de fazer.

Quatro coisas pelas quais vale medir uma animação:

- **Interativa**: responde ao que a pessoa fez, dando feedback ou apontando para algum lugar.
- **Interrompível**: as pessoas podem pular, parar ou rolar por cima. Nunca prende alguém dentro de uma animação.
- **Com propósito**: liga dois estados, então uma mudança de página, painel ou modo fica mais fácil de seguir.
- **Performática**: segura o framerate num celular mediano, não só no seu notebook.

Se você quiser ir mais fundo, especialmente no lado interativo, as [notas de Rauno Freiberg sobre interaction design](https://rauno.me/craft/interaction-design) valem o tempo.

## Fechando

![Arte em pixel de um guru de animações web, meditando no ar, manipulando código e gráficos ao redor, num templo antigo e calmo. Estátuas de pedra, entalhes, uma cachoeira suave ao fundo. Tons quentes de pôr do sol, sombras intricadas](./web-monk.png)

Nada disso é um argumento contra animação. Eu _gosto_ de animação. É um argumento para gastar ela onde faz alguma coisa, e para de fato checar num celular de verdade se ainda parece bom quando você não é a pessoa que fez.

O teste que eu volto: eu ainda gostaria disso na quinta visita? Quando a resposta é não, sai.

[^1]: Páginas lentas e perda de receita por insatisfação do usuário têm uma correlação forte, o que reforça a importância de otimizar tempo de carregamento (PLT) e ordem de download de recursos. Abordagens diferentes de priorização HTTP/2 nos browsers afetam bastante o desempenho do carregamento e a satisfação [(Wijnants et al., 2018)](https://dl.acm.org/doi/10.1145/3178876.3186181).

[^2]: Elementos animados em interfaces, especialmente em anúncios, podem afetar usuários negativamente, com alguns grupos, como pessoas autistas, mais afetados. Essas animações podem influenciar busca e aumentar a demanda mental, levando a mais distração ou irritação [(Uitdenbogerd et al., 2022)](https://www.scitepress.org/Link.aspx?doi=10.5220/0011074500003176).
