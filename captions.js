const messages = [
  'Curiosidade marinha: as jubartes possuem comportamentos bastante complexos. A desenvolvedora também está apresentando um comportamento curioso: tentando impressionar uma certa especialista em baleias.',

  "Curiosidade marinha: baleias conseguem se comunicar por sons que viajam por quilômetros debaixo d'água. A desenvolvedora ficou pensando se criar um site inteiro sobre elas seria suficiente para chamar a atenção da Kamila. Parece que esse assunto ainda não foi comprovado pela ciência.",

  'Curiosidade marinha: o canto das jubartes pode durar horas. A desenvolvedora tranquilamente passaria esse tempo ouvindo a Kamila falar sobre baleias. (tchola eu)',

  'Curiosidade marinha: as jubartes são conhecidas por seus saltos impressionantes. (não consegui pensar piada nessa, sorry)',

  'Curiosidade marinha: existem aproximadamente 90 espécies de cetáceos. A desenvolvedora poderia pesquisar todas elas, mas aparentemente está mais interessada em uma especialista em particular... cof cof.',

  'De acordo com vossa senhoria Kamila, os machos jubarte dão aqueles saltos enormes e fazem um biiiig splash para impressionar as fêmeas. A desenvolvedora não sabe fazer isso, então resolveu criar um site. Cada um com suas habilidades.',

  'Curiosidade marinha: as baleias são animais extremamente inteligentes. A desenvolvedora sabe disso e também sabe que tentar impressionar uma pessoa que entende muito mais de baleias do que ela é uma decisão mais arriscada. (Todas as informações citadas foi VOCÊ que me disse, se tiver errado ema ema.)',

  'Curiosidade marinha: os machos jubarte fazem acrobacias para impressionar possíveis parceiras. A desenvolvedora está fazendo um site inteiro. Não sabemos quem está se esforçando mais.',

  'Curiosidade marinha: baleias podem reconhecer padrões sonoros e aprender vocalizações. A desenvolvedora espera que a Kamila reconheça o padrão: toda curiosidade acaba virando uma desculpa para falar com ela.',

  'Curiosidade marinha: existem muitas formas de demonstrar interesse no oceano. Algumas baleias saltam, outras cantam. A desenvolvedora programa. Cada espécie com seu método de conquista.',

  'Curiosidade marinha: ainda não existe um estudo que comprove que criar um site sobre baleias seja uma estratégia eficaz de conquista. A desenvolvedora decidiu contribuir com a pesquisa.',

  'Curiosidade marinha: dizem que o oceano é cheio de peixes. A desenvolvedora não está interessada em nenhum deles. Seu interesse científico sempre foi bastante específico.'
];

const MESSAGE_INTERVAL = 30;

export function createCaptions(main) {
  const captions = document.createElement('div');
  captions.className = 'ocean-caption';

  main.appendChild(captions);

  let shuffledMessages = [];
  let lastSlot = -1;

  function shuffleMessages() {
    shuffledMessages = [...messages];

    for (let i = shuffledMessages.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [shuffledMessages[i], shuffledMessages[j]] =
        [shuffledMessages[j], shuffledMessages[i]];
    }
  }

  function update(elapsed) {
    const slot = Math.floor(elapsed / MESSAGE_INTERVAL);

    if (slot !== lastSlot) {
      lastSlot = slot;

      const messageIndex = slot % messages.length;

      if (messageIndex === 0) {
        shuffleMessages();
      }

      captions.classList.remove('visible');

      const message = shuffledMessages[messageIndex];

      setTimeout(() => {
        captions.textContent = message;
        captions.classList.add('visible');
      }, 700);
    }
  }

  shuffleMessages();

  return { update };
}