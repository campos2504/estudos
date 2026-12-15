/* Fundamentos: aulas curtas, passo a passo. Cada aula: { id, title, summary, level, steps: [{ title, html }] } */
(function () {
  'use strict';

  window.BH_LESSONS = [
    {
      id: 'o-que-avalia',
      title: 'O que a entrevista comportamental avalia',
      summary: 'Por que ela existe, o que o entrevistador anota e como a sua resposta vira nota.',
      level: 'Base',
      steps: [
        {
          title: 'Passado prevê futuro',
          html: `<p>A entrevista comportamental parte de uma premissa simples: <b>a melhor previsão de como você vai agir é como você agiu antes</b>. Por isso as perguntas começam com "Conte sobre uma vez em que..." (<i>Tell me about a time when...</i>) e não com "O que você faria se...".</p>
<p>Perguntas hipotéticas convidam respostas ideais. Perguntas sobre o passado pedem fatos: o que aconteceu, o que <b>você</b> fez, qual foi o resultado. Fatos podem ser aprofundados com follow-ups até o entrevistador ter confiança de que a história é real e de que o papel descrito é o seu.</p>
<div class="callout accent"><p><b>Consequência prática:</b> você não improvisa boas respostas na hora. Você chega com 8 a 12 histórias reais preparadas e escolhe qual contar para cada pergunta.</p></div>`
        },
        {
          title: 'O que o entrevistador procura',
          html: `<p>Cada pergunta mira uma ou duas <b>competências</b> (liderança, conflito, ambiguidade, foco no cliente...). Enquanto você fala, o entrevistador anota <b>sinais</b>, positivos e negativos, ligados a essas competências.</p>
<ul>
<li><b>Escopo:</b> o tamanho do problema, quantas pessoas e sistemas envolvidos.</li>
<li><b>Contribuição pessoal:</b> o que você decidiu e fez, separado do que o time fez.</li>
<li><b>Julgamento:</b> por que você escolheu esse caminho, quais alternativas considerou.</li>
<li><b>Resultado:</b> o que mudou, de preferência em números.</li>
<li><b>Autoconsciência:</b> o que você aprendeu e faria diferente.</li>
</ul>
<p>Uma história ótima tecnicamente pode receber nota baixa se não mostrar a competência que a pergunta pedia. Responda à pergunta feita.</p>`
        },
        {
          title: 'Como a resposta vira nota',
          html: `<p>Nas empresas grandes, cada entrevistador preenche um formulário com nota por competência, em escala do tipo <i>strong no hire</i> a <i>strong hire</i>, e cita trechos da sua resposta como evidência. Depois, um comitê (ou o <i>debrief</i>) compara as notas.</p>
<p>Isso tem três consequências:</p>
<ol>
<li><b>Frases específicas viram evidência.</b> "Reduzi o tempo de deploy de 40 para 8 minutos" é anotável. "Melhorei bastante o deploy" não é.</li>
<li><b>Ausência de sinal é sinal fraco.</b> Se você não diz o que fez, o entrevistador não pode supor.</li>
<li><b>Consistência importa.</b> Na Amazon, um <i>Bar Raiser</i> de fora do time participa e pode vetar a contratação. Histórias contraditórias entre entrevistas pesam contra.</li>
</ol>`
        },
        {
          title: 'Formato típico',
          html: `<p>Uma rodada comportamental costuma durar 45 a 60 minutos:</p>
<ul>
<li><b>2–5 min:</b> apresentações e "Tell me about yourself".</li>
<li><b>30–45 min:</b> 3 a 5 perguntas principais, cada uma com 2 a 4 follow-ups.</li>
<li><b>5–10 min:</b> suas perguntas para o entrevistador.</li>
</ul>
<p>Com follow-ups, cada história ocupa 8 a 12 minutos. Por isso a resposta inicial deve ter <b>2 a 3 minutos</b>: completa o bastante para mostrar a estrutura, curta o bastante para deixar espaço às perguntas.</p>
<div class="callout"><p>Em empresas que fazem entrevista técnica e comportamental juntas, a parte comportamental pode ter só 10 a 15 minutos. Tenha versões de 1 minuto das suas histórias.</p></div>`
        }
      ]
    },
    {
      id: 'star',
      title: 'Método STAR e variações',
      summary: 'Situação, Tarefa, Ação, Resultado. Proporções, variações CAR e SOAR, e exemplos lado a lado.',
      level: 'Base',
      steps: [
        {
          title: 'As quatro partes',
          html: `<table class="tbl"><thead><tr><th>Parte</th><th>Pergunta que responde</th><th>Peso</th></tr></thead><tbody>
<tr><td><b>S</b>ituation</td><td>Onde, quando, qual era o contexto e o desafio?</td><td class="mono">~15%</td></tr>
<tr><td><b>T</b>ask</td><td>Qual era a <b>sua</b> responsabilidade ou objetivo?</td><td class="mono">~10%</td></tr>
<tr><td><b>A</b>ction</td><td>O que <b>você</b> fez, passo a passo, e por quê?</td><td class="mono">~55%</td></tr>
<tr><td><b>R</b>esult</td><td>O que mudou? Em números. O que você aprendeu?</td><td class="mono">~20%</td></tr>
</tbody></table>
<p>O erro mais comum é inverter as proporções: dois minutos de contexto e quinze segundos de ação. O contexto serve apenas para o entrevistador entender por que a ação foi difícil ou importante.</p>
<div class="callout accent"><p><b>Regra prática:</b> se você ainda está na Situação depois de 30 segundos, corte.</p></div>`
        },
        {
          title: 'Variações: CAR, SOAR e STAR-L',
          html: `<ul>
<li><b>CAR</b> (Context, Action, Result): junta Situação e Tarefa. Bom para respostas curtas e para quem tende a se alongar no contexto.</li>
<li><b>SOAR</b> (Situation, Obstacle, Action, Result): troca a Tarefa pelo <b>obstáculo</b>. Útil para perguntas de conflito, ambiguidade e resultado apesar de dificuldade, porque força você a nomear o que tornava a situação difícil.</li>
<li><b>STAR-L</b> ou STARR: acrescenta <b>Learning</b> (ou Reflection) no fim. Muito valorizado em perguntas de falha e feedback.</li>
</ul>
<p>Não importa qual sigla você usa. Importa que o ouvinte saiba sempre em que parte da história está e que a maior parte do tempo seja sobre o que você fez.</p>`
        },
        {
          title: 'Exemplo ruim e exemplo bom',
          html: `<p class="muted">Pergunta: <i>"Conte sobre uma vez em que você discordou de alguém do time."</i></p>
<div class="compare">
<div class="compare-col bad"><div class="compare-label">Resposta fraca</div>
<p>No meu último emprego <mark class="an" data-n="1">a gente</mark> tinha um sistema legado bem complicado, que vinha de outra empresa que foi comprada, com muita coisa antiga, e o time estava sempre apagando incêndio. <mark class="an" data-n="2">Teve uma discussão sobre se a gente devia reescrever ou não.</mark> <mark class="an" data-n="1">Nós</mark> conversamos bastante e no fim decidimos refatorar aos poucos. <mark class="an" data-n="3">Deu certo e o sistema ficou bem melhor.</mark></p>
<ol class="notes">
<li>"A gente", "nós": não dá para saber o que você fez.</li>
<li>O conflito não aparece: quem discordou de quem, sobre o quê, com que argumentos?</li>
<li>Resultado vago e sem aprendizado.</li>
</ol></div>
<div class="compare-col good"><div class="compare-label">Resposta forte</div>
<p><mark class="an ok" data-n="1">Em 2023 eu era responsável pelo serviço de pagamentos</mark>, que tinha 3 incidentes graves por mês. Um colega sênior propôs reescrever tudo em 6 meses; <mark class="an ok" data-n="2">eu discordava porque congelaríamos melhorias enquanto o risco continuava.</mark> <mark class="an ok" data-n="3">Eu levantei</mark> os incidentes dos últimos 12 meses e mostrei que 70% vinham de dois módulos. <mark class="an ok" data-n="3">Propus</mark> isolar esses dois primeiro e conversei com ele em particular para entender a preocupação dele, que era a dificuldade de testar o código antigo. Incluí testes de contrato no plano. Ele aceitou. <mark class="an ok" data-n="4">Em 10 semanas, os incidentes caíram para menos de 1 por mês.</mark> <mark class="an ok" data-n="5">Aprendi a levar dados antes de discordar e a perguntar o que está por trás da posição do outro.</mark></p>
<ol class="notes">
<li>Situação em uma frase, com o seu papel.</li>
<li>Conflito real, com a posição dos dois lados.</li>
<li>Verbos na primeira pessoa: o que você fez.</li>
<li>Resultado com número e prazo.</li>
<li>Aprendizado explícito.</li>
</ol></div>
</div>`
        },
        {
          title: 'O que torna uma resposta forte',
          html: `<ol>
<li><b>"Eu" em vez de "nós".</b> O time importa, mas a vaga é para você. Use "nós" para o contexto e "eu" para as ações. Se o resultado foi coletivo, diga qual foi a sua parte.</li>
<li><b>Números.</b> Porcentagem, tempo, dinheiro, usuários, incidentes, tamanho do time. Se não tem o número exato, use uma estimativa honesta ("cerca de 30%").</li>
<li><b>Conflito ou dificuldade real.</b> Uma história sem tensão não mostra nada. O que tornava aquilo difícil? Quem discordava?</li>
<li><b>Raciocínio explícito.</b> Não só o que você fez, mas por que. Alternativas consideradas e descartadas.</li>
<li><b>Aprendizado.</b> O que mudou na sua forma de trabalhar. Melhor ainda: onde você aplicou depois.</li>
<li><b>Recente e relevante.</b> Prefira histórias dos últimos 2–3 anos e de escopo compatível com a vaga.</li>
</ol>`
        },
        {
          title: 'Checklist antes de usar uma história',
          html: `<ul class="checklist">
<li>Consigo contar em 2–3 minutos sem ler.</li>
<li>A Situação cabe em duas frases.</li>
<li>Fica claro qual era a minha responsabilidade.</li>
<li>Há pelo menos três ações concretas na primeira pessoa.</li>
<li>Há um número no resultado.</li>
<li>Há uma dificuldade real (conflito, risco, restrição).</li>
<li>Sei responder "o que faria diferente?".</li>
<li>Aguento três follow-ups de detalhe técnico ou de pessoas.</li>
</ul>
<p>O <a href="#/historias">banco de histórias</a> deste app verifica vários desses pontos enquanto você escreve.</p>`
        }
      ]
    },
    {
      id: 'tmay',
      title: 'Tell me about yourself',
      summary: 'A estrutura presente–passado–futuro, com exemplo e erros comuns.',
      level: 'Abertura',
      steps: [
        {
          title: 'Para que serve essa pergunta',
          html: `<p>"Tell me about yourself" (ou "Walk me through your background") abre quase toda entrevista. Não é conversa casual: é a primeira impressão e define o que o entrevistador vai perguntar depois.</p>
<p>O objetivo é responder, em <b>60 a 120 segundos</b>, três coisas: quem você é profissionalmente, o que já fez de relevante e por que está aqui.</p>
<div class="callout"><p>Não é a sua biografia nem o seu currículo lido em voz alta. O entrevistador já tem o currículo.</p></div>`
        },
        {
          title: 'Presente, passado, futuro',
          html: `<table class="tbl"><thead><tr><th>Bloco</th><th>Conteúdo</th><th>Tempo</th></tr></thead><tbody>
<tr><td><b>Presente</b></td><td>Cargo atual, área, escopo e uma conquista recente com número.</td><td class="mono">~30 s</td></tr>
<tr><td><b>Passado</b></td><td>Duas experiências anteriores que explicam como você chegou aqui e que se ligam à vaga.</td><td class="mono">~40 s</td></tr>
<tr><td><b>Futuro</b></td><td>O que você busca agora e por que esta vaga e esta empresa.</td><td class="mono">~20 s</td></tr>
</tbody></table>
<p>Escolha o que contar pela relevância para a vaga, não pela ordem cronológica. Termine no futuro: isso convida a próxima pergunta para onde você quer.</p>`
        },
        {
          title: 'Exemplo',
          html: `<div class="example-box">
<p><span class="tag">Presente</span> Sou engenheira de software sênior na Fintech X, no time de pagamentos. Lidero tecnicamente um grupo de quatro pessoas e, no último ano, conduzi a migração do processamento de cartões para uma arquitetura orientada a eventos, o que reduziu falhas de cobrança em 35%.</p>
<p><span class="tag">Passado</span> Antes disso, passei três anos em uma consultoria, onde trabalhei com clientes de varejo e aprendi a traduzir requisitos de negócio em sistemas. Foi lá que comecei a me interessar por sistemas distribuídos e confiabilidade.</p>
<p><span class="tag">Futuro</span> Agora quero aplicar isso em uma escala maior. O time de vocês está reconstruindo a plataforma de checkout para vários países, e é exatamente o tipo de problema em que eu tenho experiência e em que quero crescer.</p>
</div>
<p class="muted small">Cerca de 120 palavras: menos de 1 minuto em ritmo calmo.</p>
<p><b>English version (opening):</b> <i>"I'm a senior software engineer at Fintech X, on the payments team. Over the last year I led the migration of our card processing to an event-driven architecture, which cut failed charges by 35%..."</i></p>`
        },
        {
          title: 'Erros comuns',
          html: `<ul>
<li><b>Começar na faculdade</b> e andar cronologicamente: o melhor material fica para o fim, quando a atenção já caiu.</li>
<li><b>Passar de 3 minutos.</b> Ensaiar com cronômetro resolve.</li>
<li><b>Só adjetivos</b> ("sou proativo, comunicativo") sem fatos.</li>
<li><b>Vida pessoal</b> sem relação com o trabalho. Um detalhe humano curto pode funcionar; um parágrafo não.</li>
<li><b>Não ligar à vaga.</b> Sem o bloco "futuro", o entrevistador não sabe por que você está ali.</li>
<li><b>Decorar palavra por palavra.</b> Memorize a estrutura e os números, não o texto.</li>
</ul>`
        }
      ]
    },
    {
      id: 'why',
      title: 'Why this company? Why are you leaving?',
      summary: 'Motivação específica e saída positiva: estrutura e o que não dizer.',
      level: 'Abertura',
      steps: [
        {
          title: 'Why this company?',
          html: `<p>A pergunta testa duas coisas: se você pesquisou e se a sua motivação é verdadeira. Use três camadas:</p>
<ol>
<li><b>Produto ou missão:</b> algo específico que você conhece ou usa, e por que importa.</li>
<li><b>Desafio:</b> o problema técnico ou de negócio que o time enfrenta (blog de engenharia, palestras, notícias, descrição da vaga).</li>
<li><b>Encaixe:</b> a ponte entre esse desafio e a sua experiência.</li>
</ol>
<div class="example-box"><p>"Uso o app de vocês para investir há dois anos e o que mais me chama atenção é a velocidade de lançamento. Li o post do time de engenharia sobre a migração para monorepo e o problema de build em escala que vocês descrevem é parecido com o que resolvi na minha empresa atual, onde reduzi o tempo de CI de 25 para 7 minutos. Quero trabalhar nesse tipo de problema com um volume dez vezes maior."</p></div>
<p><b>Evite:</b> "empresa inovadora e líder de mercado" (serve para qualquer uma), salário e benefícios como motivo principal, e elogios sem conteúdo.</p>`
        },
        {
          title: 'Why are you leaving?',
          html: `<p>A regra é falar do que você <b>busca</b>, não do que está fugindo. A resposta deve ser curta (20–40 segundos) e positiva sobre o emprego atual.</p>
<ul>
<li><b>Escopo:</b> "Aprendi muito, mas o produto estabilizou e quero trabalhar em escala maior."</li>
<li><b>Área:</b> "Quero me aprofundar em infraestrutura, e lá isso não existe como trilha."</li>
<li><b>Crescimento:</b> "Quero assumir liderança técnica de um time, e a estrutura atual não tem essa posição."</li>
<li><b>Desligamento ou layoff:</b> diga com naturalidade e sem drama. "Minha posição foi eliminada em uma reestruturação que atingiu 20% da empresa." Em seguida, fale do que busca.</li>
</ul>
<div class="callout bad"><p><b>Nunca:</b> falar mal do gestor, do time ou da empresa. Mesmo quando é verdade, o entrevistador imagina você dizendo o mesmo deles daqui a dois anos.</p></div>`
        },
        {
          title: 'Where do you see yourself in five years?',
          html: `<p>Mostre direção, não um cargo exato. Fale de escopo e impacto ("liderar tecnicamente uma área inteira", "ser referência em sistemas de pagamento") e de como esta vaga contribui para isso.</p>
<p>Evite respostas que sinalizem saída rápida ("abrir minha empresa no ano que vem") ou falta de reflexão ("não sei, onde a vida me levar").</p>`
        }
      ]
    },
    {
      id: 'fracassos',
      title: 'Fracassos e pontos fracos',
      summary: 'Como escolher uma falha real, estruturar a resposta e falar de pontos fracos sem clichê.',
      level: 'Essencial',
      steps: [
        {
          title: 'Por que perguntam sobre falhas',
          html: `<p>Ninguém procura alguém que nunca errou. A pergunta mede <b>autoconsciência</b> (você reconhece o próprio erro?), <b>responsabilidade</b> (assume ou culpa outros?) e <b>aprendizado</b> (mudou algo?).</p>
<p>Na Amazon, isso aparece em Earn Trust ("vocally self-critical") e Ownership. No Google, em humildade intelectual.</p>`
        },
        {
          title: 'Escolhendo a falha certa',
          html: `<ul>
<li><b>Real:</b> teve consequência concreta (prazo, cliente, incidente, dinheiro).</li>
<li><b>Sua:</b> você teve responsabilidade direta, não foi só o contexto.</li>
<li><b>Não eliminatória:</b> não envolve ética, nem uma competência central da vaga em nível grave.</li>
<li><b>Superada:</b> você mudou algo depois e consegue mostrar.</li>
</ul>
<div class="callout bad"><p>"Meu maior erro foi me dedicar demais" não é uma falha. O entrevistador percebe e a nota cai.</p></div>`
        },
        {
          title: 'Estrutura: falha, dono, conserto, mudança',
          html: `<ol>
<li><b>Contexto curto</b> e o que deu errado, com a consequência.</li>
<li><b>Sua parte:</b> "O erro foi meu: eu..." Sem atenuantes longos.</li>
<li><b>O que você fez para remediar</b> no momento.</li>
<li><b>O que mudou depois</b>, com um exemplo de aplicação.</li>
</ol>
<p>Dedique pelo menos <b>metade do tempo</b> às partes 3 e 4. A história é sobre a recuperação, não sobre o erro.</p>
<div class="example-box"><p>"Estimei a migração do banco em duas semanas sem conversar com o time de dados. <b>O erro foi meu</b>: subestimei os jobs que dependiam do schema antigo. Atrasamos o lançamento em dez dias e o time de marketing perdeu a data de campanha. Assim que percebi, avisei o gestor e o marketing com um novo plano e fiz uma lista de todas as dependências com o time de dados. Desde então, toda estimativa minha acima de uma semana passa por um mapeamento de dependências com os times vizinhos; nos três projetos seguintes, entreguei dentro da margem de 10%."</p></div>`
        },
        {
          title: 'Pontos fracos',
          html: `<p>Mesma lógica: um ponto fraco <b>real</b>, com <b>exemplo</b>, e o que você faz para <b>compensar</b>, com progresso.</p>
<ul>
<li>Bons exemplos: delegar pouco, falar pouco em reuniões grandes, dificuldade em dizer não, se aprofundar demais antes de compartilhar um rascunho, pouca experiência com uma tecnologia relevante.</li>
<li>Ruins: perfeccionismo genérico, "trabalho demais", ou algo central para a vaga sem plano ("não gosto de programar" para vaga de engenharia).</li>
</ul>
<div class="example-box"><p>"Eu tendia a só mostrar o trabalho quando estava quase pronto. Em um projeto, isso fez eu descobrir tarde uma mudança de requisito e perder uma semana. Hoje compartilho um documento de uma página no primeiro dia e peço revisão em 48 horas. No último trimestre, isso evitou retrabalho em dois projetos."</p></div>`
        }
      ]
    },
    {
      id: 'perguntas-entrevistador',
      title: 'Perguntas para fazer ao entrevistador',
      summary: 'O que perguntar no fim, por categoria, e o que evitar.',
      level: 'Fechamento',
      steps: [
        {
          title: 'Por que isso conta',
          html: `<p>"Do you have any questions for us?" faz parte da avaliação. Perguntas boas mostram interesse, preparação e senioridade. E servem para você decidir se quer a vaga.</p>
<p>Prepare <b>cinco ou seis</b> e use duas ou três, escolhidas conforme o entrevistador (engenheiro, gestor, alguém de produto) e o que já foi respondido.</p>`
        },
        {
          title: 'Perguntas por objetivo',
          html: `<h3>Sobre o trabalho</h3>
<ul><li>Como seria um primeiro trimestre de sucesso nesta função?</li><li>Qual é o maior desafio técnico do time nos próximos seis meses?</li><li><i>What does a typical week look like for someone in this role?</i></li></ul>
<h3>Sobre o time</h3>
<ul><li>Como o time decide o que construir? Quem participa?</li><li>Como vocês lidam com discordâncias técnicas?</li><li><i>How do you handle on-call and incidents?</i></li></ul>
<h3>Sobre crescimento</h3>
<ul><li>Como é avaliado o desempenho e o que diferencia quem é promovido?</li><li>Que tipo de pessoa costuma se dar bem aqui?</li></ul>
<h3>Para o entrevistador</h3>
<ul><li>O que fez você entrar na empresa e o que fez você ficar?</li><li><i>What's something you'd change about how the team works?</i></li></ul>`
        },
        {
          title: 'O que evitar',
          html: `<ul>
<li>"Não, acho que já está tudo claro."</li>
<li>Perguntas cuja resposta está na página inicial do site.</li>
<li>Começar por salário, férias e benefícios: guarde para o recrutador.</li>
<li>"Como eu me saí?": coloca o entrevistador numa posição desconfortável. Prefira "Há algo na minha experiência sobre o qual você gostaria que eu falasse mais?"</li>
</ul>`
        }
      ]
    },
    {
      id: 'armadilhas',
      title: 'Armadilhas comuns',
      summary: 'Os erros que mais derrubam boas histórias.',
      level: 'Essencial',
      steps: [
        {
          title: 'Erros de conteúdo',
          html: `<ul>
<li><b>Nós, nós, nós.</b> O entrevistador termina sem saber o que você fez.</li>
<li><b>História hipotética.</b> "Normalmente eu faria..." Responda com uma situação real; se não tiver, diga e conte a mais próxima.</li>
<li><b>Sem conflito.</b> Tudo correu bem, todos concordaram: não há nada a avaliar.</li>
<li><b>Sem resultado</b> ou resultado do time sem a sua parte.</li>
<li><b>Culpar outros.</b> Gestor, time, prazo, cliente. Mesmo quando foi assim, o foco deve estar no que você fez.</li>
<li><b>História errada para a pergunta.</b> Pediram conflito e você contou sobre prazo.</li>
<li><b>História velha.</b> Algo de oito anos atrás sugere que nada relevante aconteceu desde então.</li>
</ul>`
        },
        {
          title: 'Erros de forma',
          html: `<ul>
<li><b>Contexto longo demais.</b> Mais de 30 segundos de Situação.</li>
<li><b>Resposta de 5 minutos.</b> Sem espaço para follow-ups, o entrevistador interrompe e você perde o controle da narrativa.</li>
<li><b>Resposta de 40 segundos.</b> Pouco sinal; o entrevistador precisa arrancar cada detalhe.</li>
<li><b>Jargão interno</b> e siglas da sua empresa sem explicação.</li>
<li><b>Texto decorado</b>, recitado sem naturalidade e frágil a interrupções.</li>
<li><b>Reutilizar a mesma história</b> em várias perguntas da mesma entrevista. Tenha variedade.</li>
</ul>`
        },
        {
          title: 'Quando você não tem uma história',
          html: `<p>Acontece. Três saídas honestas:</p>
<ol>
<li><b>Peça um momento:</b> "Posso pensar alguns segundos?" Silêncio curto é melhor que uma história ruim.</li>
<li><b>Adapte uma história próxima</b> e diga: "Não vivi exatamente isso, mas a situação mais parecida foi..."</li>
<li><b>Use outro contexto</b> (faculdade, voluntariado, projeto pessoal) se for júnior, deixando claro qual é.</li>
</ol>
<p>Nunca invente. Follow-ups de detalhe desmontam histórias inventadas em dois minutos.</p>`
        }
      ]
    },
    {
      id: 'senioridade',
      title: 'Diferenças por senioridade',
      summary: 'Júnior, pleno, sênior e staff: escopo, influência e ambiguidade esperados.',
      level: 'Avançado',
      steps: [
        {
          title: 'A mesma pergunta, barras diferentes',
          html: `<p>A pergunta "Conte sobre um projeto difícil" é igual para todos os níveis. O que muda é o que conta como resposta forte.</p>
<table class="tbl"><thead><tr><th>Nível</th><th>Escopo</th><th>Influência</th><th>Ambiguidade</th></tr></thead><tbody>
<tr><td><b>Júnior</b></td><td>Tarefas e funcionalidades bem definidas</td><td>Dentro do time, com apoio</td><td>Problema definido, solução a descobrir</td></tr>
<tr><td><b>Pleno</b></td><td>Funcionalidades inteiras, pequenos projetos</td><td>Time e times vizinhos</td><td>Requisitos incompletos</td></tr>
<tr><td><b>Sênior</b></td><td>Projetos com vários meses e pessoas</td><td>Vários times, produto, liderança local</td><td>Problema pouco definido</td></tr>
<tr><td><b>Staff+</b></td><td>Área, plataforma, direção técnica</td><td>Organização inteira, executivos</td><td>Nem o problema está claro; você o define</td></tr>
</tbody></table>`
        },
        {
          title: 'O que mostrar em cada nível',
          html: `<ul>
<li><b>Júnior:</b> aprendizado rápido, pedir ajuda bem, assumir tarefas até o fim, receber feedback. Histórias de faculdade e estágio valem.</li>
<li><b>Pleno:</b> autonomia em entregas completas, qualidade, colaboração com outras áreas, primeiras experiências de mentoria.</li>
<li><b>Sênior:</b> decisões técnicas com trade-offs, influência sem autoridade, mentoria consistente, lidar com conflito entre times, resultados de negócio.</li>
<li><b>Staff e acima:</b> visão de longo prazo, mudança de direção de vários times, alinhamento com executivos, multiplicar a eficácia de outros, decisões sob grande ambiguidade.</li>
</ul>
<div class="callout accent"><p><b>Armadilha de nível:</b> um candidato sênior que só conta histórias de execução individual tende a ser avaliado como pleno. Escolha histórias com o escopo do nível que você quer.</p></div>`
        },
        {
          title: 'Gestão de pessoas',
          html: `<p>Para vagas de gestão, entram competências próprias: contratar, desenvolver, lidar com baixo desempenho, demissões, montar times, gerir gestores. Tenha histórias específicas para cada uma, com números (retenção, promoções, tempo de contratação, satisfação do time).</p>`
        }
      ]
    },
    {
      id: 'leadership-principles',
      title: 'Amazon Leadership Principles',
      summary: 'Os 16 princípios, o que cada um pede e como mapear suas histórias.',
      level: 'Empresas',
      steps: [
        {
          title: 'Como a Amazon usa os princípios',
          html: `<p>Na Amazon, cada entrevistador recebe dois ou três Leadership Principles (LPs) para avaliar. Todas as perguntas comportamentais são desenhadas para um LP específico, e o <i>Bar Raiser</i> verifica se a barra foi mantida.</p>
<p>Outras empresas usam valores parecidos com nomes diferentes (Googleyness no Google, os valores da Meta, o growth mindset na Microsoft). Os LPs são uma boa taxonomia geral: se você tem histórias para os 16, cobre quase qualquer entrevista comportamental.</p>`
        },
        {
          title: 'Os 16 princípios',
          html: `<div id="lp-list-mount"></div>`
        },
        {
          title: 'Mapeando histórias aos LPs',
          html: `<ol>
<li><b>Liste 10 a 12 histórias</b> fortes, de preferência dos últimos três anos.</li>
<li><b>Para cada uma, marque 2 a 4 LPs</b> que ela demonstra bem. Uma história de migração arriscada pode cobrir Ownership, Dive Deep e Deliver Results.</li>
<li><b>Monte a matriz</b> histórias × LPs e procure lacunas. Os mais cobrados costumam ser Customer Obsession, Ownership, Dive Deep, Have Backbone, Deliver Results e Earn Trust.</li>
<li><b>Tenha duas histórias por LP importante</b>: em um loop de 4 a 5 entrevistas o mesmo LP pode aparecer duas vezes e repetir a história pesa contra.</li>
<li><b>Ajuste a ênfase</b> na hora: a mesma história contada para Dive Deep destaca a investigação; para Deliver Results, o prazo e o resultado.</li>
</ol>
<p>A <a href="#/matriz">matriz de cobertura</a> faz isso automaticamente a partir das histórias que você cadastrar.</p>`
        },
        {
          title: 'Erros específicos da Amazon',
          html: `<ul>
<li><b>Respostas sem dados</b> em LPs como Dive Deep e Deliver Results.</li>
<li><b>Have Backbone sem discordância real</b> ou sem o "commit" depois.</li>
<li><b>Customer Obsession sem cliente.</b> Defina quem era o cliente (interno serve).</li>
<li><b>Frugality confundida com cortar custos de qualquer jeito.</b> O ponto é engenhosidade sob restrição.</li>
<li><b>Ignorar os dois LPs mais novos</b> (Earth's Best Employer e Success and Scale Bring Broad Responsibility), que já aparecem em entrevistas, sobretudo para cargos de liderança.</li>
</ul>`
        }
      ]
    },
    {
      id: 'banco-historias',
      title: 'Construindo seu banco de histórias',
      summary: 'Como garimpar histórias, quantas ter e como reaproveitar a mesma história em várias perguntas.',
      level: 'Essencial',
      steps: [
        {
          title: 'Garimpando histórias',
          html: `<p>Passe por cada emprego (ou semestre, se for júnior) e responda:</p>
<ul>
<li>Do que mais me orgulho aqui? O que foi mais difícil?</li>
<li>Quando discordei de alguém? Quando errei?</li>
<li>Quando ajudei alguém a crescer? Quando recebi um feedback duro?</li>
<li>Quando tive que decidir sem informação? Quando entreguei com pouco recurso?</li>
<li>Que métricas melhoraram por causa do meu trabalho?</li>
</ul>
<p>Anote tudo em uma linha, sem filtro. Depois escolha as 10 a 12 mais fortes e escreva em STAR.</p>`
        },
        {
          title: 'Quantas e quais',
          html: `<p>Com <b>8 a 12 histórias bem preparadas</b> você responde 90% das perguntas. Busque variedade:</p>
<ul>
<li>pelo menos uma de <b>falha</b>, uma de <b>conflito</b>, uma de <b>liderança</b> e uma de <b>cliente</b>;</li>
<li>histórias de <b>contextos diferentes</b> (projetos, empresas, tipos de problema);</li>
<li>escopo compatível com o <b>nível da vaga</b>.</li>
</ul>
<p>A <a href="#/matriz">matriz</a> mostra quais competências ainda não têm história.</p>`
        },
        {
          title: 'Versão curta e versão longa',
          html: `<p>Prepare cada história em dois tamanhos:</p>
<ul>
<li><b>Curta (≈ 1 min, 120–150 palavras):</b> para entrevistas mistas, para o "Tell me about yourself" ou quando o entrevistador está com pressa.</li>
<li><b>Longa (≈ 3 min, 350–450 palavras):</b> o STAR completo, com detalhes de ação e resultado.</li>
</ul>
<p>Em português, o ritmo de fala confortável fica entre 130 e 150 palavras por minuto. O app usa 140 para estimar a duração.</p>`
        },
        {
          title: 'Ensaiar sem decorar',
          html: `<ol>
<li>Fale a história em voz alta, com cronômetro. Grave.</li>
<li>Ouça a gravação: conte os "nós", os "tipo", e veja se o número do resultado aparece.</li>
<li>Reescreva só os pontos fracos.</li>
<li>Repita em dias espaçados (1, 3, 7 e 14 dias). A <a href="#/revisao">revisão espaçada</a> do app lembra você.</li>
<li>Peça para alguém fazer follow-ups aleatórios, ou use a <a href="#/simulada">entrevista simulada</a>.</li>
</ol>`
        }
      ]
    },
    {
      id: 'ingles',
      title: 'Entrevistas em inglês',
      summary: 'Frases úteis, conectores, vocabulário de impacto e erros frequentes de quem fala português.',
      level: 'Idioma',
      steps: [
        {
          title: 'Frases para estruturar',
          html: `<dl class="phrases">
<dt>Situação</dt><dd><i>"At my previous company, I was responsible for..."</i><br><i>"About a year ago, our team was facing..."</i></dd>
<dt>Tarefa</dt><dd><i>"My goal was to..."</i><br><i>"I was tasked with..."</i> · <i>"I owned..."</i></dd>
<dt>Ação</dt><dd><i>"The first thing I did was..."</i><br><i>"I decided to... because..."</i><br><i>"I set up a meeting with... to understand..."</i></dd>
<dt>Resultado</dt><dd><i>"As a result, we reduced... by 30%."</i><br><i>"This led to..."</i> · <i>"In the end..."</i></dd>
<dt>Aprendizado</dt><dd><i>"What I learned from this was..."</i><br><i>"Looking back, I would have..."</i></dd>
</dl>`
        },
        {
          title: 'Conectores e ganhar tempo',
          html: `<dl class="phrases">
<dt>Sequência</dt><dd><i>first, then, after that, at the same time, eventually, in the end</i></dd>
<dt>Causa e efeito</dt><dd><i>because, since, so, as a result, which meant that, that's why</i></dd>
<dt>Contraste</dt><dd><i>however, although, even though, on the other hand, despite</i></dd>
<dt>Pensar</dt><dd><i>"That's a great question. Let me think for a second."</i><br><i>"Let me give you an example from my time at..."</i></dd>
<dt>Pedir clareza</dt><dd><i>"Just to make sure I understand, are you asking about...?"</i><br><i>"Could you rephrase that?"</i></dd>
<dt>Corrigir-se</dt><dd><i>"Sorry, let me rephrase that."</i> · <i>"What I mean is..."</i></dd>
</dl>`
        },
        {
          title: 'Vocabulário de impacto',
          html: `<p>Verbos de ação fortes no passado, em vez de <i>did</i>, <i>made</i>, <i>worked on</i>:</p>
<div class="word-grid">
<span>led</span><span>drove</span><span>owned</span><span>designed</span><span>built</span><span>launched</span><span>shipped</span><span>reduced</span><span>increased</span><span>improved</span><span>streamlined</span><span>automated</span><span>migrated</span><span>negotiated</span><span>convinced</span><span>aligned</span><span>mentored</span><span>coached</span><span>unblocked</span><span>prioritized</span><span>investigated</span><span>identified</span><span>proposed</span><span>escalated</span>
</div>
<p>Para números: <i>"cut latency from 800 to 200 milliseconds"</i>, <i>"by roughly 40 percent"</i>, <i>"saved about 20 engineering hours a week"</i>, <i>"grew from 5 to 50 thousand users"</i>.</p>`
        },
        {
          title: 'Erros comuns de quem fala português',
          html: `<table class="tbl"><thead><tr><th>Evite</th><th>Prefira</th></tr></thead><tbody>
<tr><td><i>"I have worked there in 2021"</i></td><td><i>"I worked there in 2021"</i> (passado simples para datas)</td></tr>
<tr><td><i>"We made a meeting"</i></td><td><i>"We had / I set up a meeting"</i></td></tr>
<tr><td><i>"I'm responsible for it since 2022"</i></td><td><i>"I've been responsible for it since 2022"</i></td></tr>
<tr><td><i>"Actually"</i> no sentido de "atualmente"</td><td><i>"currently"</i>; <i>actually</i> é "na verdade"</td></tr>
<tr><td><i>"Pretend to"</i> no sentido de "pretender"</td><td><i>"intend to"</i>, <i>"plan to"</i></td></tr>
<tr><td><i>"Push"</i> para tudo</td><td><i>"advocate for"</i>, <i>"drive"</i>, <i>"encourage"</i></td></tr>
<tr><td><i>"The data shows that..."</i> sem número</td><td><i>"The data showed a 12% drop in..."</i></td></tr>
</tbody></table>
<p>Fale um pouco mais devagar do que em português. Clareza vale mais que vocabulário sofisticado. Treine as mesmas histórias nos dois idiomas usando o seletor de idioma na <a href="#/pratica">prática</a>.</p>`
        }
      ]
    }
  ];
})();
