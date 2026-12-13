---
id: guide-web-animations-usability
title: "Animações web: um guia para não enlouquecer seus usuários"
description: "O que eu aprendi sobre movimento, performance e acessibilidade depois de publicar um hero com uma grid de Fibonacci animada que deixou meu próprio site lento."
date: "2024-01-17"
tags:
  - UX
  - Web
  - Animações
  - Performance
thumbnail:
  src: ../../covers/vertigo.png
  alt: Um personagem laranja com tontura levanta a mão para se proteger das janelas de navegador que giram ao seu redor.
---

Ninguém nunca saiu de um site porque um fade foi sutil demais. As pessoas vão embora porque a página engasga, porque a rolagem parou de se comportar como deveria, ou porque alguma coisa deslizou na frente do parágrafo que elas estavam tentando ler pela terceira vez.

De tudo que entra numa página, animação é o mais fácil de exagerar e o mais difícil de perceber quando passou do ponto. Um movimento bem encaixado dá uma satisfação parecida com [zerar o Tetris](https://www.nytimes.com/2024/01/03/arts/tetris-beat-blue-scuti.html). Disparar seis ao mesmo tempo transforma o site num incômodo.

## A animação travada no hero que eu publiquei

Eu aprendi isso na primeira versão deste site, que abria com uma animação em cascata logo no carregamento: uma grid baseada na sequência de Fibonacci, com elementos deslizando, crescendo e se movendo. Eu achei ótimo até ver num celular mediano e começar a me perguntar por que estava tão lenta. Por que engasgava tanto. Por que estava tão... _travada_.

Uma animação travada não consegue manter um framerate estável, então pula quadros e se move aos trancos. Na maioria das vezes, ela pede mais trabalho do que o aparelho consegue terminar nos poucos milissegundos entre um quadro e outro: imagens pesadas demais, um `filter: blur()` custoso, SVGs complexos ou simulações de física.

![Uma pilha de elementos de interface sobre um celular esmaga o personagem laranja.](../../web-animations/overloaded-phone.png)

A minha grid de Fibonacci esbarrou exatamente nisso: elementos demais se mexendo ao mesmo tempo, logo no carregamento. A animação feita para chamar atenção acabou deixando a primeira impressão lenta. Num hero isso pesa ainda mais, porque é a primeira coisa que aparece na tela, e carregamentos lentos fazem você perder visitantes rápido[^1].

Alguns cuidados evitam que as animações derrubem a página:

- Ajuste o tamanho das imagens ao layout e reduza a resolução sempre que puder, principalmente em elementos animados.
- Evite animar propriedades que obrigam o navegador a refazer layout ou paint (`top`, `left`, `bottom`, `right`, `width`, `height`, `filter`). Prefira `transform` e `opacity`.
- Faça a interface funcionar bem num aparelho lento primeiro, e só depois adicione as animações.
- Teste em aparelhos mais modestos e conexões lentas, não apenas na máquina em que você desenvolveu.
- Quando uma animação parecer travada, não deixe passar. Abra a aba Performance do DevTools e veja o que está estourando o tempo de cada quadro. Vinte minutos ali ensinam bastante.

Em aparelhos mais antigos ou simples, animações pesadas podem deixar uma página funcional quase impossível de usar.

## Movimento é um problema de acessibilidade

Se alguém configurou o sistema operacional para reduzir movimento, respeite a escolha. Essa preferência chega ao navegador como `prefers-reduced-motion`, e atendê-la começa com uma única media query.

Distúrbios vestibulares, que afetam o ouvido interno e o cérebro, podem transformar movimento na tela em tontura, náusea e desorientação. Animações que piscam rápido podem disparar epilepsia fotossensível. Mesmo animações que não piscam podem aumentar a carga mental e distrair quem tenta buscar algo na página, com impacto maior em pessoas autistas[^2].

## Deixe o scroll em paz

Scroll hijacking é quando um site toma conta da rolagem padrão do navegador. Você rola para baixo e um elemento muda de lugar em vez de a página subir, ou uma página vertical de repente começa a andar para o lado.

Isso irrita porque rolar é a única interação que todo mundo já domina. Quando você tira essa previsibilidade, a página parece quebrada. Imagine um livro em que virar a página às vezes volta três folhas e às vezes pula um capítulo inteiro.

Tecnologias assistivas também dependem da rolagem padrão para navegar pelo conteúdo. Quebrar isso pesa mais justamente para quem mais precisa de previsibilidade.

![O personagem arrasta a barra de rolagem para baixo, mas a página o puxa para o lado.](../../web-animations/sideways-scroll.png)

Animações ligadas ao scroll ainda têm lugar quando não atrapalham o navegador:

- **Mantenha a rolagem nativa no comando**: associe o efeito ao progresso da rolagem sem interceptar a rodinha do mouse nem o toque, para que a pessoa navegue no próprio ritmo.
- **Teste em diferentes entradas**: a rolagem muda de aparelho para aparelho e de navegador para navegador. Experimente no trackpad, na rodinha do mouse e no celular.
- **Deixe uma rota para a rolagem comum**: ative efeitos de scroll apenas com `prefers-reduced-motion: no-preference` (ou volte ao layout estático com `reduce`, sem esconder o conteúdo) e ofereça um botão para desligar o efeito em páginas mais carregadas.

## Toda animação precisa ter uma função

As animações que vale a pena manter têm um papel claro. Elas mostram o que mudou, de onde algo veio ou para onde foi, deixam uma espera evidente ou tornam um fluxo com várias etapas mais fácil de acompanhar.

Eu acho que animação na web tem mais a ver com jogo do que com filme. Num filme, a linha do tempo corre quer você queira ou não. Na web, quem visita controla o ritmo, escolhe para onde ir e o que pular, e a interface precisa responder a isso.

Uma animação na web não é uma cena que você exibe para uma plateia. É uma resposta. Um botão que reage ao hover ou um menu que desliza a partir do botão que o abriu funcionam porque respondem a uma ação que a pessoa acabou de fazer.

Quatro qualidades para buscar numa animação:

- **Interativa**: responde a uma ação, dá retorno visual ou guia o olhar para o lugar certo.
- **Interrompível**: a pessoa pode parar, pular ou seguir rolando. Nunca prenda ninguém dentro de uma animação.
- **Com propósito**: conecta dois estados para deixar uma troca de página, painel ou modo mais fácil de entender.
- **Performática**: mantém o framerate estável num celular mediano, não apenas no seu notebook.

Se você quiser se aprofundar, especialmente na parte interativa, as [notas de Rauno Freiberg sobre interaction design](https://rauno.me/craft/interaction-design) valem a leitura.

## Fechando

![De olhos fechados, o personagem sorri ao tocar em um interruptor.](../../web-animations/purposeful-motion.png)

Nada disso é um argumento contra animação. Eu _gosto_ de animação. A ideia é usar movimento onde ele realmente serve para alguma coisa, e testar num celular de verdade se a experiência continua boa para quem não construiu a página.

A pergunta que eu sempre me faço: eu ainda gostaria disso na quinta visita? Quando a resposta é não, eu tiro.

[^1]: Tempos lentos de carregamento (PLT) têm forte correlação com insatisfação do usuário e perda de receita, e diferenças na forma como os navegadores priorizam recursos em HTTP/2 afetam bastante o desempenho do carregamento e a satisfação [(Wijnants et al., 2018)](https://dl.acm.org/doi/10.1145/3178876.3186181).

[^2]: Elementos animados em interfaces, especialmente em anúncios, podem aumentar a demanda mental e gerar distração ou irritação em tarefas de busca, afetando mais usuários autistas do que não autistas [(Uitdenbogerd et al., 2022)](https://www.scitepress.org/Link.aspx?doi=10.5220/0011074500003176).
