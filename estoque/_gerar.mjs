// Gera estoque/<id>/post.json dos 24 posts de 22/12/2026 a 31/01/2027 (feito em 09/12/2026, sem créditos do Higgsfield).
// Uso: node estoque/_gerar.mjs   (só reescreve os post.json que ainda estão em estoque/)
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const AQUI = fileURLToPath(new URL(".", import.meta.url));
const CTA = "Peça seu diagnóstico gratuito: link na bio ou WhatsApp (11) 93929-9209.";
const B = "biblioteca/", O = "biblioteca/objetos/";
const leg = (gancho, cena, origem, ex, tags) => [gancho, cena, origem, CTA, ...(ex ? [`A conversa do ${ex} é um exemplo.`] : []), tags].join("\n\n");
const cl = (t) => ({ de: "cliente", texto: t }), au = (t) => ({ de: "aurora", texto: t });
const P = [];
const dia = (data) => new Date(data + "T12:00:00-03:00").getDay();
const reel = (data, slug, tema, clima, legenda, cenas) => P.push({ id: `${data}-${slug}`, publicar_em: `${data}T${dia(data) === 0 ? "19:00" : "19:30"}:00-03:00`, formato: "reel", tema, legenda, musica: { clima }, cenas });
const car = (data, slug, tema, legenda, cenas) => P.push({ id: `${data}-${slug}`, publicar_em: `${data}T${dia(data) === 6 ? "10:30" : "12:30"}:00-03:00`, formato: "carrossel", tema, legenda, cenas });

// 1 · ter 22/12
reel("2026-12-22", "salao-semana-de-natal", "gelo", "animado",
  leg("Semana de Natal: o salão lota, e o WhatsApp também.",
    "Mão ocupada, cadeira cheia e o celular vibrando no balcão. Uma cliente quer saber se ainda tem horário antes do dia 24. Se a resposta demora, ela tenta outro salão.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, anota o pedido e passa para a sua equipe confirmar.",
    "vídeo", "#salaodebeleza #natal #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Salão · semana de Natal", texto: "Cadeira cheia. *WhatsApp também.*", fundo: B + "dia-salao.jpg", artefatos: [O + "sino.png"] },
    { tipo: "digitando", etiqueta: "Mensagem nova", texto: "Oi! Ainda tem horário para escova antes do dia 24?" },
    { tipo: "conversa", nome: "Salão Exemplo", mensagens: [cl("Oi! Ainda tem horário para escova antes do dia 24?"), au("Oi! Sou a Aurora, atendente de IA do salão. Anotei seu pedido: escova antes do dia 24. A equipe confirma o horário por aqui.")] },
    { tipo: "palavras", titulo: "Enquanto você atende", palavras: ["Responde.", "Anota.", "*Avisa.*"] },
    { tipo: "frase", texto: "Ninguém fica *sem resposta.*", artefatos: [O + "balao-conversa.png"] },
  ]);

// 2 · qui 24/12
car("2026-12-24", "vai-fechar-avise-antes", "noite",
  leg("Vai fechar no fim de ano? Avise antes de fechar.",
    "O cliente passa na porta, encontra fechado e não sabe quando você volta. Ou manda mensagem no dia 26 e fica sem resposta até janeiro.",
    "Quatro lugares resolvem isso: o WhatsApp, o Google, o site e o Instagram. Na Origem Digital, o site mostra o horário certo e a atendente de inteligência artificial avisa a data de volta para quem chamar.",
    null, "#pequenosnegocios #fimdeano #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Fim de ano", texto: "Vai fechar? *Avise antes.*", apoio: "4 lugares onde o cliente procura o seu horário.", fundo: B + "noite-cidade-janela.jpg" },
    { tipo: "objeto", objeto: O + "balao-conversa.png", etiqueta: "1 · WhatsApp", texto: "Ligue a *mensagem de ausência*", apoio: "Diga o dia em que você volta e por onde pedir urgência." },
    { tipo: "objeto", objeto: O + "lupa.png", etiqueta: "2 · Google", texto: "Marque o *horário especial*", apoio: "No Perfil da Empresa, para ninguém achar que está aberto." },
    { tipo: "site", etiqueta: "3 · Site", texto: "Um aviso *logo no começo*", paineis: ["Fechado de 24 a 1º", "Voltamos dia 2", "Botão de WhatsApp"] },
    { tipo: "objeto", objeto: O + "calendario.png", etiqueta: "4 · Instagram", texto: "Fixe um post com *as datas*", apoio: "E repita nos stories na véspera." },
    { tipo: "lista", etiqueta: "Para salvar", titulo: "Avisou nos *4 lugares?*", itens: ["Mensagem de ausência no WhatsApp", "Horário especial no Google", "Aviso no começo do site", "Post fixado no Instagram"] },
  ]);

// 3 · sáb 26/12
car("2026-12-26", "atendente-ia-faz-e-nao-faz", "gelo",
  leg("O que uma atendente de IA faz. E o que ela não faz.",
    "Ela responde em segundos, a qualquer hora, as perguntas que se repetem: horário, endereço, como funciona, como marcar. Ela não finge ser gente, não inventa resposta e não decide no lugar de um profissional.",
    "Na Origem Digital, a Aurora sempre se apresenta como inteligência artificial e passa para a sua equipe o que precisa de uma pessoa.",
    "post", "#inteligenciaartificial #atendimentoaocliente #whatsappbusiness #pequenosnegocios #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Sem enrolação", texto: "Atendente de IA: o que faz e *o que não faz*", apoio: "Para você decidir sabendo dos dois lados.", fundo: B + "dia-mesa-trabalho.jpg" },
    { tipo: "lista", etiqueta: "O que faz", titulo: "Ela *faz*", itens: ["Responde em segundos, 24 horas", "Tira as dúvidas que se repetem", "Anota o pedido do cliente", "Avisa a sua equipe"] },
    { tipo: "lista", etiqueta: "O que não faz", titulo: "Ela *não faz*", riscar: true, itens: ["Fingir que é uma pessoa", "Inventar preço ou prazo", "Dar orientação técnica", "Decidir no lugar da equipe"] },
    { tipo: "conversa", nome: "Clínica Exemplo", mensagens: [cl("Esse remédio pode tomar junto com o outro?"), au("Oi! Sou a Aurora, atendente de IA da clínica. Essa dúvida quem responde é a doutora. Já avisei a equipe, que te chama por aqui.")] },
    { tipo: "comparar", etiqueta: "No dia a dia", esquerda: { titulo: "Sem atendente", itens: ["Pergunta espera alguém livre", "Equipe repete a mesma resposta"] }, direita: { titulo: "Com a Aurora", itens: ["Resposta em segundos", "Equipe cuida do que é delicado"] } },
  ]);

// 4 · dom 27/12
reel("2026-12-27", "recesso-cliente-nao-sabe", "noite", "calmo",
  leg("Você está de recesso. O cliente não sabe.",
    "Entre o Natal e o Ano-Novo alguém manda mensagem querendo um orçamento para janeiro. Sem resposta, ele não sabe se você fechou por uma semana ou de vez.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, avisa a data de volta, anota o pedido e deixa tudo pronto para a sua equipe retomar.",
    "vídeo", "#pequenosnegocios #fimdeano #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "27 de dezembro", texto: "Você de recesso. *O cliente não sabe.*", fundo: B + "noite-sofa-domingo.mp4", artefatos: [O + "lua.png"] },
    { tipo: "digitando", etiqueta: "Mensagem nova", texto: "Boa noite! Vocês fazem orçamento para começar em janeiro?" },
    { tipo: "conversa", nome: "Empresa Exemplo", mensagens: [cl("Boa noite! Vocês fazem orçamento para começar em janeiro?"), au("Boa noite! Sou a Aurora, atendente de IA. A equipe volta dia 4. Já anotei seu pedido para ela te chamar na volta.")] },
    { tipo: "objeto", objeto: O + "calendario.png", texto: "Na volta, o pedido *já está anotado.*" },
    { tipo: "frase", texto: "Descansar não é *sumir.*", fundo: B + "noite-cidade-janela.mp4" },
  ]);

// 5 · ter 29/12
reel("2026-12-29", "janeiro-procura-no-google", "gelo", "animado",
  leg("Em janeiro, muita gente procura um lugar novo. A procura começa no Google.",
    "Clínica, academia, salão, oficina: a pessoa digita o serviço e o bairro. Se o seu negócio só existe no Instagram, pode ficar de fora dessa busca.",
    "A Origem Digital faz o site do seu negócio, pensado para o celular, com o que você faz, onde fica, horário e botão de WhatsApp. A primeira versão fica pronta em até 15 dias úteis.",
    null, "#sitesprofissionais #google #pequenosnegocios #marketingdigital #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Janeiro", texto: "O cliente novo *procura no Google.*", fundo: B + "dia-dona-celular.mp4", foco: "cima", artefatos: [O + "lupa.png"] },
    { tipo: "digitando", etiqueta: "Na busca", texto: "clínica de estética perto de mim" },
    { tipo: "site", etiqueta: "O que ele quer achar", texto: "Um site que *responde rápido*", paineis: ["O que você faz", "Onde fica e horário", "Botão de WhatsApp"] },
    { tipo: "lista", titulo: "Sem site, *falta*", riscar: true, itens: ["Endereço fácil de achar", "Horário atualizado", "Um jeito de chamar"] },
    { tipo: "frase", texto: "Primeira versão em até *15 dias úteis.*", artefatos: [O + "foguete.png"] },
  ]);

// 6 · qui 31/12
car("2026-12-31", "tres-arrumacoes-antes-de-2027", "noite",
  leg("3 arrumações no atendimento antes de 2027 começar.",
    "Nenhuma precisa de ferramenta nova: conferir o horário que aparece no Google, escrever as respostas das perguntas que mais chegam e combinar quem olha o WhatsApp em cada horário.",
    "Quando isso já não dá conta, a Origem Digital monta o site e a atendente de inteligência artificial que responde 24 horas por dia.",
    null, "#pequenosnegocios #anonovo #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Último dia do ano", texto: "*3 arrumações* antes de 2027", apoio: "Simples, de graça e dá para fazer hoje.", fundo: B + "noite-maos-celular.jpg" },
    { tipo: "objeto", objeto: O + "relogio.png", etiqueta: "Arrumação 1", texto: "Confira o *horário no Google*", apoio: "Horário errado faz o cliente ir até a porta à toa." },
    { tipo: "objeto", objeto: O + "balao-conversa.png", etiqueta: "Arrumação 2", texto: "Escreva as *respostas prontas*", apoio: "Preço, endereço, formas de pagamento, como marcar." },
    { tipo: "objeto", objeto: O + "escudo.png", etiqueta: "Arrumação 3", texto: "Combine *quem responde*", apoio: "Em cada horário, uma pessoa cuida do WhatsApp." },
    { tipo: "lista", etiqueta: "Para salvar", titulo: "Pronto para *2027?*", itens: ["Horário certo no Google", "Respostas prontas escritas", "Alguém responsável pelo WhatsApp"] },
    { tipo: "frase", etiqueta: "E depois", texto: "O que se repete, a atendente de IA *responde.*", apoio: "24 horas por dia, sempre se apresentando como IA." },
  ]);

// 7 · sáb 02/01
car("2027-01-02", "whatsapp-baguncado-4-arrumacoes", "gelo",
  leg("WhatsApp da empresa bagunçado? 4 arrumações que já vêm no aplicativo.",
    "Conversa de cliente misturada com grupo da família, pedido perdido no meio, a mesma resposta digitada de novo. O WhatsApp Business tem etiquetas, respostas rápidas, mensagem de saudação e perfil comercial. Muita gente nunca ligou.",
    "Quando o volume passa do que dá para organizar na mão, a Origem Digital liga uma atendente de inteligência artificial no seu WhatsApp.",
    null, "#whatsappbusiness #atendimentoaocliente #pequenosnegocios #dicasdenegocio #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Comece o ano arrumado", texto: "WhatsApp *bagunçado?*", apoio: "4 arrumações que já vêm no WhatsApp Business.", fundo: B + "dia-mesa-trabalho.jpg" },
    { tipo: "objeto", objeto: O + "estrela.png", etiqueta: "1 · Etiquetas", texto: "Separe por *etiqueta*", apoio: "Novo cliente, orçamento enviado, aguardando pagamento." },
    { tipo: "objeto", objeto: O + "raio.png", etiqueta: "2 · Respostas rápidas", texto: "Salve as *respostas rápidas*", apoio: "Digite a barra e a resposta pronta aparece." },
    { tipo: "objeto", objeto: O + "sino.png", etiqueta: "3 · Saudação", texto: "Ligue a *mensagem de saudação*", apoio: "Quem chama pela primeira vez já sabe que foi visto." },
    { tipo: "objeto", objeto: O + "celular.png", etiqueta: "4 · Perfil", texto: "Complete o *perfil comercial*", apoio: "Endereço, horário e site, sem o cliente precisar perguntar." },
    { tipo: "lista", etiqueta: "Para salvar", titulo: "As *4 arrumações*", itens: ["Etiquetas nas conversas", "Respostas rápidas salvas", "Mensagem de saudação ligada", "Perfil comercial completo"] },
  ]);

// 8 · dom 03/01
reel("2027-01-03", "primeira-segunda-do-ano", "noite", "calmo",
  leg("Amanhã é a primeira segunda do ano.",
    "Domingo à noite muita gente decide que desta vez vai: marcar a consulta, começar o tratamento, cuidar da alimentação. A mensagem sai na hora. A recepção só abre às oito.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, anota o pedido e avisa a recepção.",
    "vídeo", "#clinica #nutricionista #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Domingo · 3 de janeiro", texto: "Amanhã é a *primeira segunda do ano.*", fundo: B + "noite-celular-cabeceira.jpg", artefatos: [O + "calendario.png"] },
    { tipo: "digitando", etiqueta: "22h10 · mensagem nova", texto: "Boa noite! Quero marcar uma consulta com a nutricionista." },
    { tipo: "conversa", nome: "Clínica Exemplo", mensagens: [cl("Boa noite! Quero marcar uma consulta com a nutricionista."), au("Boa noite! Sou a Aurora, atendente de IA da clínica. Anotei seu pedido. A recepção abre às 8h e te chama com os horários.")] },
    { tipo: "numero", valor: 24, de: 24, sufixo: "h", texto: "por dia, até no *domingo.*" },
    { tipo: "frase", texto: "A vontade de começar *não espera a segunda.*", fundo: B + "noite-clinica-cidade.mp4" },
  ]);

// 9 · ter 05/01
reel("2027-01-05", "voltou-das-ferias-whatsapp", "gelo", "animado",
  leg("Voltou das férias e o WhatsApp está cheio?",
    "Mensagem do dia 28, do dia 30, do dia 2. Algumas já nem fazem sentido responder: a pessoa resolveu em outro lugar. Dá para descansar sem deixar a fila crescer.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, responde na hora quem chama e anota o que precisa de você, para a sua equipe retomar na volta.",
    null, "#pequenosnegocios #ferias #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Volta das férias", texto: "Você descansou. *O WhatsApp não.*", fundo: B + "dia-cafe.jpg", artefatos: [O + "celular.png"] },
    { tipo: "lista", titulo: "Esperando *desde dezembro*", riscar: true, itens: ["Pedido de orçamento", "Dúvida sobre horário", "Cliente querendo marcar"] },
    { tipo: "palavras", titulo: "Com a atendente de IA", palavras: ["Responde.", "Anota.", "*Avisa.*"] },
    { tipo: "comparar", esquerda: { titulo: "Sem atendente", itens: ["Fila de mensagens velhas"] }, direita: { titulo: "Com a Aurora", itens: ["Respondido e anotado"] } },
    { tipo: "frase", texto: "Na próxima folga, *descanse de verdade.*", artefatos: [O + "estrela.png"] },
  ]);

// 10 · qui 07/01
car("2027-01-07", "site-nao-aparece-4-coisas", "noite",
  leg("Seu site não aparece no Google? Confira estas 4 coisas.",
    "Ninguém controla a posição no Google, mas dá para não atrapalhar: ter o Perfil da Empresa preenchido, escrever no site o serviço e o bairro, abrir bem no celular e manter endereço e horário iguais em todo lugar.",
    "Os sites da Origem Digital já saem pensados para o celular, com o que você faz, onde fica e botão de WhatsApp.",
    null, "#google #sitesprofissionais #pequenosnegocios #marketingdigital #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Site e Google", texto: "Seu site *não aparece?*", apoio: "4 coisas para conferir antes de desistir dele.", fundo: B + "noite-abstrato-vidro.jpg" },
    { tipo: "objeto", objeto: O + "lupa.png", etiqueta: "1 · Perfil da Empresa", texto: "Tem perfil *no Google?*", apoio: "É grátis e é ele que aparece no mapa." },
    { tipo: "site", etiqueta: "2 · Texto do site", texto: "Diz *o que faz e onde?*", paineis: ["Serviço com nome", "Bairro e cidade", "Horário"] },
    { tipo: "objeto", objeto: O + "celular.png", etiqueta: "3 · Celular", texto: "Abre bem *no celular?*", apoio: "Quem procura um negócio perto costuma estar com o telefone na mão." },
    { tipo: "objeto", objeto: O + "escudo.png", etiqueta: "4 · Dados iguais", texto: "Endereço igual *em todo lugar?*", apoio: "Site, Google e Instagram com o mesmo endereço e telefone." },
    { tipo: "lista", etiqueta: "Para salvar", titulo: "Os *4 itens*", itens: ["Perfil da Empresa preenchido", "Serviço e bairro no texto", "Bom no celular", "Mesmos dados em todo lugar"] },
  ]);

// 11 · sáb 09/01
car("2027-01-09", "agenda-no-caderno-ou-na-conversa", "gelo",
  leg("Agenda no caderno funciona. Até o cliente querer marcar às onze da noite.",
    "Marcar um horário costuma ser um vai e vem: tem vaga quinta? De manhã ou à tarde? Pode ser às dez? Cada resposta espera alguém estar livre para olhar a agenda.",
    "No Agente Avançado da Origem Digital (atendente com agendamento), a Aurora, atendente de inteligência artificial, mostra os horários livres e deixa marcado na própria conversa.",
    "post", "#agendamento #clinica #salaodebeleza #atendimentoaocliente #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Agenda", texto: "Marcar horário *sem vai e vem*", apoio: "Como funciona a atendente com agendamento.", fundo: B + "dia-clinica-recepcao.jpg" },
    { tipo: "lista", etiqueta: "Hoje", titulo: "O *vai e vem*", riscar: true, itens: ["Tem vaga na quinta?", "De manhã ou à tarde?", "Pode ser às 10h?", "Confirmado? Alô?"] },
    { tipo: "conversa", nome: "Estúdio Exemplo", mensagens: [cl("Oi! Tem horário quinta de manhã?"), au("Oi! Sou a Aurora, atendente de IA do estúdio. Quinta tenho 9h ou 10h30. Qual fica melhor?"), cl("10h30!"), au("Pronto! Ficou quinta às 10h30. A confirmação chega por aqui.")] },
    { tipo: "objeto", objeto: O + "calendario.png", etiqueta: "Para a equipe", texto: "O horário *fica na agenda*", apoio: "Sem ninguém precisar copiar a conversa à mão." },
    { tipo: "comparar", etiqueta: "A diferença", esquerda: { titulo: "No caderno", itens: ["Só marca com alguém livre", "Vai e vem de mensagens"] }, direita: { titulo: "Na conversa", itens: ["Marca a qualquer hora", "Uma conversa só"] } },
  ]);

// 12 · dom 10/01
reel("2027-01-10", "petshop-ferias-hospedagem", "noite", "animado",
  leg("Janeiro: o tutor viaja, e o pet precisa de um lugar.",
    "Domingo à noite, mala quase pronta, ele lembra que ainda não viu onde o cachorro vai ficar. Manda mensagem para o pet shop. Fechado.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, anota as datas e passa para a sua equipe confirmar a vaga.",
    "vídeo", "#petshop #hotelpet #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Pet shop · férias", texto: "O tutor viaja. *E o pet?*", fundo: B + "noite-petshop.jpg", artefatos: [O + "lua.png"] },
    { tipo: "digitando", etiqueta: "21h30 · mensagem nova", texto: "Oi! Vocês têm hospedagem para cachorro de 15 a 20 de janeiro?" },
    { tipo: "conversa", nome: "Pet Shop Exemplo", mensagens: [cl("Oi! Vocês têm hospedagem para cachorro de 15 a 20 de janeiro?"), au("Oi! Sou a Aurora, atendente de IA do pet shop. Anotei: hospedagem de 15 a 20/01. A equipe confirma a vaga amanhã cedo.")] },
    { tipo: "palavras", titulo: "Loja fechada, atendimento não", palavras: ["Responde.", "Anota.", "*Encaminha.*"] },
    { tipo: "frase", texto: "Loja fechada. *Pedido anotado.*", artefatos: [O + "sino.png"] },
  ]);

// 13 · ter 12/01
reel("2027-01-12", "oficina-revisao-antes-da-viagem", "gelo", "animado",
  leg("Férias de janeiro: muita gente lembra da revisão na véspera da viagem.",
    "O mecânico está embaixo de um carro, com a mão suja, e o celular toca de novo com a mesma pergunta: dá para revisar antes de sexta?",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, anota o carro e o prazo e passa para a oficina confirmar.",
    "vídeo", "#oficinamecanica #revisao #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Oficina · janeiro", texto: "Mão na graxa. *Celular tocando.*", fundo: B + "dia-oficina.jpg", artefatos: [O + "relogio.png"] },
    { tipo: "digitando", etiqueta: "Mensagem nova", texto: "Bom dia! Dá para fazer a revisão antes de sexta? Vou viajar." },
    { tipo: "conversa", nome: "Oficina Exemplo", mensagens: [cl("Bom dia! Dá para fazer a revisão antes de sexta? Vou viajar."), au("Bom dia! Sou a Aurora, atendente de IA da oficina. Me diz o modelo e o ano do carro? Passo para a equipe confirmar o dia.")] },
    { tipo: "comparar", esquerda: { titulo: "Sem resposta", itens: ["Cliente liga para outra"] }, direita: { titulo: "Com a Aurora", itens: ["Pedido anotado na hora"] } },
    { tipo: "frase", texto: "Você termina o serviço. *Ela responde.*", artefatos: [O + "balao-conversa.png"] },
  ]);

// 14 · qui 14/01
car("2027-01-14", "ia-nao-e-digite-1", "noite",
  leg("Atendente de IA não é o robô do \"digite 1\".",
    "Todo mundo já ficou preso num menu: digite 1 para isso, 2 para aquilo, opção inválida. A pessoa só queria saber se abre no sábado.",
    "A Aurora, atendente de inteligência artificial da Origem Digital, entende a pergunta escrita do jeito do cliente, responde com as informações do seu negócio e chama a sua equipe quando o assunto pede uma pessoa.",
    "post", "#inteligenciaartificial #chatbot #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Não confunda", texto: "IA não é o robô do *\"digite 1\"*", apoio: "3 diferenças que o seu cliente sente.", fundo: B + "noite-maos-celular.jpg" },
    { tipo: "lista", etiqueta: "O menu antigo", titulo: "O que *irrita*", riscar: true, itens: ["Digite 1, digite 2, digite 3", "\"Opção inválida\"", "Voltar ao menu principal"] },
    { tipo: "objeto", objeto: O + "balao-conversa.png", etiqueta: "Diferença 1", texto: "Entende *frase normal*", apoio: "O cliente escreve do jeito dele, sem escolher número." },
    { tipo: "objeto", objeto: O + "lupa.png", etiqueta: "Diferença 2", texto: "Responde com *os seus dados*", apoio: "Horário, endereço e serviços do seu negócio, não frases genéricas." },
    { tipo: "objeto", objeto: O + "sino.png", etiqueta: "Diferença 3", texto: "Sabe *chamar uma pessoa*", apoio: "Quando o assunto é delicado, avisa a sua equipe." },
    { tipo: "conversa", nome: "Loja Exemplo", mensagens: [cl("vcs abrem sabado? queria trocar um presente"), au("Oi! Sou a Aurora, atendente de IA da loja. Abrimos sábado das 9h às 14h. Sobre a troca, já aviso a equipe para te explicar.")] },
  ]);

// 15 · sáb 16/01
car("2027-01-16", "so-instagram-basta", "gelo",
  leg("Só o Instagram basta para o seu negócio?",
    "O Instagram é ótimo para mostrar o trabalho. Mas quem procura o serviço e o bairro no Google pode não chegar ao seu perfil, e quem chega precisa rolar os posts para achar o horário.",
    "O site junta tudo num lugar que é seu: o que você faz, onde fica, horário e botão de WhatsApp. A Origem Digital entrega a primeira versão em até 15 dias úteis.",
    null, "#sitesprofissionais #instagramparanegocios #pequenosnegocios #marketingdigital #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Site ou Instagram?", texto: "Só o Instagram *basta?*", apoio: "3 coisas que o site faz pelo seu negócio.", fundo: B + "dia-dona-celular.jpg", foco: "cima" },
    { tipo: "objeto", objeto: O + "lupa.png", etiqueta: "1 · Busca", texto: "Uma página para *quem procura no Google*", apoio: "Com o serviço, o bairro e o horário escritos." },
    { tipo: "site", etiqueta: "2 · Tudo num lugar", texto: "A informação *não se perde*", paineis: ["Serviços", "Endereço e horário", "Botão de WhatsApp"] },
    { tipo: "objeto", objeto: O + "escudo.png", etiqueta: "3 · É seu", texto: "O endereço *é seu*", apoio: "Não depende de alcance nem de mudança de rede social." },
    { tipo: "comparar", etiqueta: "Os dois juntos", esquerda: { titulo: "Só Instagram", itens: ["Horário perdido entre os posts", "Informação espalhada"] }, direita: { titulo: "Com o site", itens: ["Tudo num lugar só", "Um toque até o WhatsApp"] } },
  ]);

// 16 · dom 17/01
reel("2027-01-17", "chuveiro-queimou-domingo", "noite", "calmo",
  leg("Domingo, nove da noite. O chuveiro queimou.",
    "A pessoa procura um eletricista, acha três e manda mensagem para os três. Quem responde primeiro, nem que seja para combinar a visita de amanhã, sai na frente.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, anota o problema e o bairro e avisa você.",
    "vídeo", "#eletricista #prestadordeservico #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Domingo · 21h", texto: "O chuveiro *queimou.*", fundo: B + "noite-cidade-janela.mp4", artefatos: [O + "raio.png"] },
    { tipo: "digitando", etiqueta: "Mensagem para 3 eletricistas", texto: "Boa noite! Meu chuveiro queimou. Consegue vir amanhã cedo?" },
    { tipo: "conversa", nome: "Eletricista Exemplo", mensagens: [cl("Boa noite! Meu chuveiro queimou. Consegue vir amanhã cedo?"), au("Boa noite! Sou a Aurora, atendente de IA. Anotei: chuveiro queimado, visita amanhã cedo. Me passa o bairro? Já aviso o eletricista.")] },
    { tipo: "numero", valor: 24, de: 24, sufixo: "h", texto: "por dia, até *no domingo.*" },
    { tipo: "frase", texto: "Três receberam a mensagem. *Um respondeu.*", fundo: B + "noite-maos-celular.mp4" },
  ]);

// 17 · ter 19/01
reel("2027-01-19", "quando-a-ia-nao-sabe", "gelo", "calmo",
  leg("E quando a atendente de IA não sabe responder?",
    "É uma dúvida comum de quem pensa em colocar uma. A resposta certa não é inventar. É dizer que vai chamar alguém, anotar o que o cliente precisa e avisar a equipe.",
    "É assim que a Aurora, atendente de inteligência artificial da Origem Digital, funciona: responde o que está combinado e passa para uma pessoa o que não está.",
    "vídeo", "#inteligenciaartificial #atendimentoaocliente #whatsappbusiness #pequenosnegocios #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Pergunta de todo dono", texto: "E quando a IA *não sabe?*", fundo: B + "dia-abstrato-vidro.jpg", artefatos: [O + "lupa.png"] },
    { tipo: "conversa", nome: "Clínica Exemplo", mensagens: [cl("Meu convênio cobre esse exame?"), au("Oi! Sou a Aurora, atendente de IA da clínica. Isso eu não consigo confirmar. Já avisei a recepção, que te responde por aqui.")] },
    { tipo: "lista", titulo: "Ela *não*", riscar: true, itens: ["Inventa resposta", "Finge que é gente", "Deixa sem retorno"] },
    { tipo: "palavras", titulo: "O que ela faz", palavras: ["Avisa.", "Anota.", "*Encaminha.*"] },
    { tipo: "frase", texto: "Resposta certa ou *uma pessoa.*", artefatos: [O + "escudo.png"] },
  ]);

// 18 · qui 21/01
car("2027-01-21", "tres-motivos-resposta-demora", "noite",
  leg("Por que a resposta demora? 3 motivos comuns em pequenos negócios.",
    "Quase nunca é descaso. É um celular só para todo mundo, ninguém com a tarefa de olhar as mensagens e as mesmas perguntas tomando o tempo das conversas que precisam de atenção.",
    "A Origem Digital liga no seu WhatsApp uma atendente de inteligência artificial que responde o que se repete, 24 horas por dia, e deixa a equipe com o que precisa de gente.",
    null, "#atendimentoaocliente #whatsappbusiness #pequenosnegocios #dicasdenegocio #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Atendimento", texto: "Por que a resposta *demora?*", apoio: "3 motivos comuns. Nenhum é preguiça.", fundo: B + "noite-salao.jpg" },
    { tipo: "objeto", objeto: O + "celular.png", etiqueta: "Motivo 1", texto: "*Um celular* para todo mundo", apoio: "Quem está com ele está ocupado com outra coisa." },
    { tipo: "objeto", objeto: O + "relogio.png", etiqueta: "Motivo 2", texto: "Ninguém *é o responsável*", apoio: "Todo mundo olha quando dá, então ninguém olha na hora." },
    { tipo: "objeto", objeto: O + "balao-conversa.png", etiqueta: "Motivo 3", texto: "As *mesmas perguntas* tomam o dia", apoio: "Horário, endereço e preço na frente de quem quer fechar." },
    { tipo: "comparar", etiqueta: "O que muda", esquerda: { titulo: "Hoje", itens: ["Responde quando sobra tempo", "Pergunta repetida na frente"] }, direita: { titulo: "Com a Aurora", itens: ["Resposta em segundos", "Equipe no que precisa de gente"] } },
  ]);

// 19 · sáb 23/01
car("2027-01-23", "o-que-separar-para-o-site", "gelo",
  leg("O que você precisa separar para ter o seu site? Menos do que parece.",
    "Muita gente adia o site achando que precisa de texto pronto, foto profissional e uma semana livre. Na prática são quatro coisas que você já tem no celular ou na cabeça.",
    "Com o material em mãos, a Origem Digital entrega a primeira versão em até 15 dias úteis e ajusta com você.",
    null, "#sitesprofissionais #pequenosnegocios #marketingdigital #empreendedorismo #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Antes de começar", texto: "O que separar para *o seu site*", apoio: "4 coisas. Você provavelmente já tem todas.", fundo: B + "dia-mesa-trabalho.jpg" },
    { tipo: "lista", etiqueta: "Material", titulo: "As *4 coisas*", itens: ["Sua marca (logo, se tiver)", "Fotos do lugar e do trabalho", "Lista dos serviços", "Perguntas que mais chegam"] },
    { tipo: "objeto", objeto: O + "balao-conversa.png", etiqueta: "A mais importante", texto: "As *perguntas que mais chegam*", apoio: "Elas viram o texto do site e as respostas da atendente." },
    { tipo: "site", etiqueta: "O que vira", texto: "Um site *com a sua cara*", paineis: ["Seus serviços", "Suas fotos", "Seu WhatsApp"] },
    { tipo: "frase", etiqueta: "Prazo", texto: "Primeira versão em até *15 dias úteis*", apoio: "Contados depois do sinal pago e do material completo." },
  ]);

// 20 · dom 24/01
reel("2027-01-24", "loja-volta-as-aulas", "noite", "animado",
  leg("Fim das férias: a lista de material aparece no domingo à noite.",
    "As aulas voltam, falta o uniforme, o caderno, a mochila. A mãe manda mensagem para a loja às nove da noite para saber se tem o tamanho antes de sair de casa amanhã.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, anota o pedido e passa para a equipe conferir o estoque.",
    "vídeo", "#voltaasaulas #loja #atendimentoaocliente #whatsappbusiness #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Loja · volta às aulas", texto: "As aulas voltam. *A lista também.*", fundo: B + "noite-sofa-domingo.mp4", artefatos: [O + "estrela.png"] },
    { tipo: "digitando", etiqueta: "21h · mensagem nova", texto: "Oi! Tem o uniforme da escola no tamanho 10?" },
    { tipo: "conversa", nome: "Loja Exemplo", mensagens: [cl("Oi! Tem o uniforme da escola no tamanho 10?"), au("Oi! Sou a Aurora, atendente de IA da loja. Anotei: uniforme tamanho 10. A equipe confere o estoque e te responde às 9h.")] },
    { tipo: "comparar", esquerda: { titulo: "Sem resposta", itens: ["Ela passa em outra loja"] }, direita: { titulo: "Com a Aurora", itens: ["Pedido anotado à noite"] } },
    { tipo: "frase", texto: "De manhã, a equipe *só confirma.*", artefatos: [O + "sino.png"] },
  ]);

// 21 · ter 26/01
reel("2027-01-26", "clinica-preciso-remarcar", "gelo", "calmo",
  leg("\"Preciso remarcar.\" A mensagem que chega fora de hora.",
    "O paciente lembra às onze da noite que não vai conseguir ir amanhã. Se ninguém vê, o horário fica vazio e outro paciente que queria a vaga fica sem saber.",
    "No Agente Avançado da Origem Digital (atendente com agendamento), a Aurora, atendente de inteligência artificial, se apresenta, mostra os horários livres e remarca na própria conversa.",
    "vídeo", "#clinica #consultorio #agendamento #atendimentoaocliente #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Clínica · 23h", texto: "\"Preciso *remarcar.*\"", fundo: B + "dia-clinica-recepcao.mp4", artefatos: [O + "calendario.png"] },
    { tipo: "digitando", etiqueta: "Mensagem nova", texto: "Boa noite! Não vou conseguir ir amanhã às 9h. Dá para remarcar?" },
    { tipo: "conversa", nome: "Clínica Exemplo", mensagens: [cl("Não consigo ir amanhã. Dá para remarcar?"), au("Oi! Sou a Aurora, atendente de IA da clínica. Tenho quinta às 9h ou sexta às 14h."), cl("Sexta às 14h."), au("Pronto! Remarquei para sexta às 14h.")] },
    { tipo: "objeto", objeto: O + "relogio.png", texto: "O horário de amanhã *fica livre de novo.*" },
    { tipo: "frase", texto: "Agenda que se ajusta *na conversa.*" },
  ]);

// 22 · qui 28/01
car("2027-01-28", "como-responder-quanto-custa", "noite",
  leg("\"Quanto custa?\" Como responder sem a conversa morrer ali.",
    "Mandar só o número costuma encerrar o papo: o cliente lê, compara e some. Uma resposta melhor tem três partes: o valor, o que está incluído e o próximo passo.",
    "É esse o roteiro que a Aurora, atendente de inteligência artificial da Origem Digital, segue no WhatsApp do seu negócio, com os valores que você define.",
    "post", "#vendas #atendimentoaocliente #whatsappbusiness #dicasdenegocio #saopaulo"),
  [
    { tipo: "frase", etiqueta: "A pergunta de sempre", texto: "*\"Quanto custa?\"*", apoio: "Como responder sem a conversa morrer ali.", fundo: B + "noite-abstrato-vidro.jpg" },
    { tipo: "lista", etiqueta: "O que esfria a conversa", titulo: "*Evite*", riscar: true, itens: ["Mandar só o número", "\"Depende, me liga\"", "Responder no dia seguinte"] },
    { tipo: "lista", etiqueta: "A resposta em 3 partes", titulo: "*Diga*", itens: ["O valor, sem rodeio", "O que está incluído", "O próximo passo"] },
    { tipo: "conversa", nome: "Estúdio Exemplo", mensagens: [cl("Oi! Quanto custa a aula de pilates?"), au("Oi! Sou a Aurora, atendente de IA do estúdio. Temos plano de 1 ou 2 aulas por semana. Te mando o valor e o que cada um inclui?"), cl("Manda!")] },
    { tipo: "objeto", objeto: O + "cursor.png", etiqueta: "O próximo passo", texto: "Termine com *uma pergunta*", apoio: "\"Quer que eu veja um horário para você conhecer?\"" },
  ]);

// 23 · sáb 30/01
car("2027-01-30", "janeiro-acabou-3-perguntas", "gelo",
  leg("Janeiro acabou. 3 perguntas para fazer sobre o seu atendimento.",
    "Sem planilha: abra o WhatsApp da empresa e olhe o mês. Quantas conversas ficaram sem resposta? Qual pergunta mais se repetiu? Em que horário chegaram as mensagens que ninguém viu?",
    "As respostas mostram por onde começar. Se quiser olhar isso com alguém, o diagnóstico gratuito da Origem Digital é uma conversa pelo WhatsApp sobre esses pontos.",
    null, "#pequenosnegocios #atendimentoaocliente #whatsappbusiness #dicasdenegocio #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Fechamento do mês", texto: "Janeiro acabou. *3 perguntas*", apoio: "Abra o WhatsApp da empresa e responda com calma.", fundo: B + "dia-cafe.jpg" },
    { tipo: "objeto", objeto: O + "balao-conversa.png", etiqueta: "Pergunta 1", texto: "Quantas conversas ficaram *sem resposta?*", apoio: "Role a lista e conte as que terminam no cliente." },
    { tipo: "objeto", objeto: O + "lupa.png", etiqueta: "Pergunta 2", texto: "Qual pergunta *mais se repetiu?*", apoio: "Ela merece uma resposta pronta, no site e no WhatsApp." },
    { tipo: "objeto", objeto: O + "relogio.png", etiqueta: "Pergunta 3", texto: "Em que horário *ninguém viu?*", apoio: "Noite, almoço, fim de semana: anote o padrão." },
    { tipo: "lista", etiqueta: "Para salvar", titulo: "Olhe *o seu mês*", itens: ["Conversas sem resposta", "A pergunta mais repetida", "O horário que fica sem ninguém"] },
  ]);

// 24 · dom 31/01
reel("2027-01-31", "fevereiro-comeca-amanha", "noite", "calmo",
  leg("Fevereiro começa amanhã. Quem responde o seu WhatsApp hoje à noite?",
    "Último domingo de janeiro. Alguém decide resolver o que ficou para depois o mês inteiro e manda mensagem agora, enquanto lembra. Amanhã cedo ele já vai estar com a cabeça em outra coisa.",
    "Com a Origem Digital, a Aurora, atendente de inteligência artificial, se apresenta, responde em segundos, 24 horas por dia, e passa para a sua equipe o que precisa de uma pessoa.",
    "vídeo", "#pequenosnegocios #atendimentoaocliente #whatsappbusiness #inteligenciaartificial #saopaulo"),
  [
    { tipo: "frase", etiqueta: "Domingo · 31 de janeiro", texto: "Fevereiro começa amanhã. *Quem responde hoje?*", fundo: B + "noite-clinica-cidade.mp4", artefatos: [O + "lua.png"] },
    { tipo: "conversa", nome: "Seu negócio", mensagens: [cl("Boa noite! Vocês atendem amanhã? Quero resolver isso logo."), au("Boa noite! Sou a Aurora, atendente de IA. Atendemos sim, a partir das 8h. Me conta o que você precisa? Já deixo anotado.")] },
    { tipo: "palavras", titulo: "A qualquer hora", palavras: ["Responde.", "Explica.", "*Encaminha.*"] },
    { tipo: "numero", valor: 24, de: 24, sufixo: "h", texto: "por dia, *o mês inteiro.*" },
    { tipo: "frase", texto: "O cliente chamou. *Já foi respondido.*", fundo: B + "noite-maos-celular.mp4" },
  ]);

let n = 0;
for (const p of P) {
  // post que já foi liberado (está em fila/) não é recriado no estoque
  if (existsSync(join(AQUI, "..", "fila", p.id))) continue;
  mkdirSync(join(AQUI, p.id), { recursive: true });
  writeFileSync(join(AQUI, p.id, "post.json"), JSON.stringify(p, null, 2) + "\n");
  n++;
}
console.log(n, "posts escritos em estoque/");
