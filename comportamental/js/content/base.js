/* Taxonomia: competências (também usadas como categorias), Leadership Principles,
   empresas, follow-ups genéricos e itens de autoavaliação. */
(function () {
  'use strict';

  // Competências avaliadas. Cada pergunta pertence a uma categoria (uma destas ou "motivacao")
  // e marca as competências que cobre. As histórias do usuário marcam as mesmas competências.
  window.BH_COMPS = [
    { id: 'lideranca', name: 'Liderança', short: 'Liderança', desc: 'Assumir a frente, dar direção e desenvolver pessoas, com ou sem cargo formal.' },
    { id: 'conflito', name: 'Conflito', short: 'Conflito', desc: 'Discordar com respeito, resolver tensões e preservar a relação.' },
    { id: 'falha', name: 'Falha e erro', short: 'Falha', desc: 'Assumir um erro real, mostrar o que fez para corrigir e o que mudou depois.' },
    { id: 'ambiguidade', name: 'Ambiguidade', short: 'Ambiguidade', desc: 'Avançar sem informação completa, estruturar o problema e ajustar a rota.' },
    { id: 'prioridade', name: 'Prioridade e prazo', short: 'Prioridade', desc: 'Escolher o que fazer (e o que não fazer) sob restrição de tempo e recursos.' },
    { id: 'influencia', name: 'Influência sem autoridade', short: 'Influência', desc: 'Convencer pares, outros times e a liderança com argumentos e dados.' },
    { id: 'feedback', name: 'Feedback', short: 'Feedback', desc: 'Receber e dar feedback difícil, e mudar comportamento a partir dele.' },
    { id: 'impacto', name: 'Impacto e resultado', short: 'Impacto', desc: 'Entregar resultados mensuráveis e relevantes para o negócio.' },
    { id: 'equipe', name: 'Trabalho em equipe', short: 'Equipe', desc: 'Colaborar, ajudar colegas e melhorar o funcionamento do time.' },
    { id: 'cliente', name: 'Foco no cliente', short: 'Cliente', desc: 'Partir da necessidade do usuário (externo ou interno) e defender o interesse dele.' },
    { id: 'inovacao', name: 'Inovação e simplificação', short: 'Inovação', desc: 'Propor soluções novas, simplificar e questionar o status quo.' },
    { id: 'aprendizado', name: 'Aprendizado', short: 'Aprendizado', desc: 'Aprender rápido, buscar conhecimento e mudar de opinião diante de evidência.' },
    { id: 'dados', name: 'Decisão com dados', short: 'Dados', desc: 'Investigar a fundo, usar métricas e saber decidir quando os dados são incompletos.' },
    { id: 'etica', name: 'Ética e integridade', short: 'Ética', desc: 'Fazer o certo sob pressão, proteger usuários e falar quando algo está errado.' }
  ];

  window.BH_CATS = [{ id: 'motivacao', name: 'Motivação e trajetória', short: 'Motivação' }].concat(
    window.BH_COMPS.map(function (c) { return { id: c.id, name: c.name, short: c.short }; })
  );

  // Amazon Leadership Principles (os 16). Nome oficial em inglês + resumo em português.
  window.BH_LPS = [
    { id: 'CO', name: 'Customer Obsession', pt: 'Começar pelo cliente e trabalhar de trás para frente; ganhar e manter a confiança dele.', ask: 'Quem era o cliente, o que ele precisava e que decisão você tomou pensando nele, mesmo quando custava algo.' },
    { id: 'OW', name: 'Ownership', pt: 'Agir como dono, pensar no longo prazo e nunca dizer "isso não é meu trabalho".', ask: 'Algo que você assumiu além do seu escopo e levou até o fim.' },
    { id: 'IS', name: 'Invent and Simplify', pt: 'Buscar inovação e simplificação; aceitar ser mal compreendido por um tempo.', ask: 'Uma solução nova ou mais simples que você propôs e o que mudou com ela.' },
    { id: 'AR', name: 'Are Right, A Lot', pt: 'Ter bom julgamento, buscar perspectivas diferentes e tentar refutar as próprias crenças.', ask: 'Uma decisão difícil com bom julgamento, e como você testou suas premissas.' },
    { id: 'LC', name: 'Learn and Be Curious', pt: 'Nunca parar de aprender; ter curiosidade sobre novas possibilidades.', ask: 'Algo que você aprendeu por iniciativa própria e que mudou seu trabalho.' },
    { id: 'HD', name: 'Hire and Develop the Best', pt: 'Elevar a barra em cada contratação e desenvolver pessoas, inclusive por mentoria.', ask: 'Alguém que você ajudou a crescer, com evidência concreta do crescimento.' },
    { id: 'HS', name: 'Insist on the Highest Standards', pt: 'Padrões altos, às vezes vistos como irrazoáveis; não deixar defeitos passarem.', ask: 'Quando você recusou "bom o suficiente" e elevou a qualidade.' },
    { id: 'TB', name: 'Think Big', pt: 'Pensar pequeno é uma profecia autorrealizável; criar e comunicar uma direção ousada.', ask: 'Uma visão ambiciosa que você propôs e como engajou pessoas nela.' },
    { id: 'BA', name: 'Bias for Action', pt: 'Velocidade importa; muitas decisões são reversíveis e não exigem estudo extenso.', ask: 'Quando você agiu rápido com risco calculado em vez de esperar.' },
    { id: 'FR', name: 'Frugality', pt: 'Fazer mais com menos; restrição gera engenhosidade e autossuficiência.', ask: 'Um resultado obtido com recursos limitados, sem aumentar time ou orçamento.' },
    { id: 'ET', name: 'Earn Trust', pt: 'Ouvir com atenção, falar com franqueza, tratar os outros com respeito e ser autocrítico.', ask: 'Como você construiu ou recuperou a confiança de alguém.' },
    { id: 'DD', name: 'Dive Deep', pt: 'Operar em todos os níveis, conhecer os detalhes e desconfiar quando métrica e relato divergem.', ask: 'Uma investigação detalhada que encontrou a causa real de um problema.' },
    { id: 'HB', name: 'Have Backbone; Disagree and Commit', pt: 'Discordar com respeito mesmo quando é desconfortável; depois de decidido, comprometer-se por inteiro.', ask: 'Quando você discordou de alguém com mais poder e o que fez depois da decisão.' },
    { id: 'DR', name: 'Deliver Results', pt: 'Focar nos resultados-chave, entregá-los com qualidade e no prazo, apesar dos obstáculos.', ask: 'Um resultado entregue apesar de um obstáculo real.' },
    { id: 'EB', name: "Strive to be Earth's Best Employer", pt: 'Criar um ambiente seguro, produtivo e diverso; ajudar as pessoas a crescer.', ask: 'O que você fez para melhorar o ambiente e o desenvolvimento do time.' },
    { id: 'SR', name: 'Success and Scale Bring Broad Responsibility', pt: 'Considerar o efeito das decisões além da empresa: comunidade, sociedade, futuro.', ask: 'Uma decisão em que você pesou consequências amplas, não só o ganho imediato.' }
  ];

  window.BH_EMPRESAS = [
    { id: 'amazon', name: 'Amazon' },
    { id: 'google', name: 'Google' },
    { id: 'meta', name: 'Meta' }
  ];

  // Follow-ups genéricos usados na entrevista simulada.
  window.BH_FOLLOWUPS = [
    { pt: 'E se fosse de novo, o que você faria diferente?', en: 'If you could do it again, what would you do differently?' },
    { pt: 'Qual foi o SEU papel exatamente? O que você fez pessoalmente?', en: 'What exactly was YOUR role? What did you do personally?' },
    { pt: 'Como você mediu o resultado?', en: 'How did you measure the result?' },
    { pt: 'O que as outras pessoas envolvidas diriam sobre essa situação?', en: 'What would the other people involved say about this situation?' },
    { pt: 'Qual foi a parte mais difícil para você?', en: 'What was the hardest part for you?' },
    { pt: 'Alguém discordou de você? Como você lidou com isso?', en: 'Did anyone disagree with you? How did you handle it?' },
    { pt: 'Que informações você tinha na hora de decidir? O que faltava?', en: 'What information did you have when you decided? What was missing?' },
    { pt: 'O que você aprendeu e já aplicou em outra situação depois?', en: 'What did you learn, and have you applied it since?' },
    { pt: 'Quais alternativas você considerou e por que descartou?', en: 'What alternatives did you consider and why did you reject them?' },
    { pt: 'Se o resultado tivesse sido o oposto, o que teria acontecido?', en: 'If the outcome had been the opposite, what would have happened?' }
  ];

  // Autoavaliação de cada resposta.
  window.BH_CHECKLIST = [
    { id: 'star', label: 'Estrutura STAR clara', hint: 'Situação curta, tarefa explícita, ação detalhada, resultado no fim.' },
    { id: 'eu', label: '"Eu" em vez de "nós"', hint: 'Ficou claro o que você fez pessoalmente.' },
    { id: 'numero', label: 'Resultado quantificado', hint: 'Pelo menos um número: %, tempo, dinheiro, usuários, incidentes.' },
    { id: 'tempo', label: 'Duração ok (2–3 min)', hint: 'Nem resumo de 40 s, nem monólogo de 6 min.' },
    { id: 'pergunta', label: 'Respondeu à pergunta feita', hint: 'A história demonstra a competência pedida, não outra.' },
    { id: 'licao', label: 'Aprendizado explícito', hint: 'O que mudou em você ou no processo depois.' }
  ];
})();
