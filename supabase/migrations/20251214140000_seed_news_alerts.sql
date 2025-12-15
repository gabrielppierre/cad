-- Seed news and alerts for Orla Recife
-- These are relevant notifications for beach-goers in Recife/PE

INSERT INTO public.news (title, summary, category, published_at) VALUES

-- ALERTAS DE SEGURANÇA
(
  '⚠️ Alerta de Tubarão - Praia de Boa Viagem',
  'A Prefeitura do Recife reforça o alerta sobre a presença de tubarões na região. Evite banho de mar nas áreas sem proteção de recifes, especialmente durante o amanhecer, entardecer e à noite.',
  'alert',
  NOW() - INTERVAL '2 hours'
),
(
  '🚫 Praia de Brasília Teimosa imprópria para banho',
  'A CPRH (Agência Estadual de Meio Ambiente) identificou níveis elevados de coliformes fecais na Praia de Brasília Teimosa. Recomenda-se evitar o banho até nova avaliação.',
  'alert',
  NOW() - INTERVAL '6 hours'
),
(
  '🛟 Novo posto de salva-vidas instalado em Piedade',
  'A Prefeitura de Jaboatão dos Guararapes inaugurou novo posto de salva-vidas na Praia de Piedade, aumentando a segurança dos banhistas na região.',
  'news',
  NOW() - INTERVAL '1 day'
),

-- NOTÍCIAS SOBRE PRAIAS
(
  '🏖️ Praias de Recife terão monitoramento 24h no verão',
  'A partir de dezembro, as principais praias da capital pernambucana contarão com monitoramento ampliado, incluindo drones e câmeras de segurança.',
  'news',
  NOW() - INTERVAL '2 days'
),
(
  '🌊 Projeto de revitalização da orla de Boa Viagem é aprovado',
  'O projeto prevê melhorias na infraestrutura, novos quiosques padronizados, ciclovia e mais áreas verdes ao longo dos 8km de orla.',
  'news',
  NOW() - INTERVAL '3 days'
),
(
  '♿ Praias acessíveis: Recife amplia estrutura para PCDs',
  'Esteiras de acesso e cadeiras anfíbias estarão disponíveis em Boa Viagem e Pina durante toda a temporada de verão.',
  'news',
  NOW() - INTERVAL '4 days'
),

-- ALERTAS METEOROLÓGICOS
(
  '🌧️ Previsão de chuvas para o fim de semana',
  'O APAC prevê pancadas de chuva isoladas para o litoral pernambucano entre sexta e domingo. Recomenda-se atenção às condições do mar.',
  'weather',
  NOW() - INTERVAL '12 hours'
),
(
  '☀️ Índice UV muito alto - use protetor solar',
  'O índice ultravioleta está em nível muito alto (11) hoje em Recife. Recomenda-se evitar exposição ao sol entre 10h e 16h e usar protetor FPS 50+.',
  'weather',
  NOW() - INTERVAL '4 hours'
),
(
  '🌊 Ondas de até 2m previstas para esta semana',
  'Surfistas podem aproveitar! A previsão indica ondulação de sudeste trazendo ondas de 1,5m a 2m para as praias de Pernambuco.',
  'weather',
  NOW() - INTERVAL '1 day'
),

-- NOTÍCIAS DE MEIO AMBIENTE
(
  '🐢 Temporada de desova de tartarugas marinhas começou',
  'O Projeto Tamar alerta banhistas para não perturbar ninhos nas praias. Caso encontre uma tartaruga ou ninho, entre em contato pelo 0800.',
  'news',
  NOW() - INTERVAL '5 days'
),
(
  '🧹 Mutirão de limpeza nas praias acontece neste sábado',
  'Voluntários se reunirão às 7h na Praia de Boa Viagem para o mutirão mensal de limpeza. Todos são bem-vindos!',
  'news',
  NOW() - INTERVAL '2 days'
),

-- EVENTOS E SERVIÇOS
(
  '🚴 Bike PE: novas estações na orla de Boa Viagem',
  '5 novas estações do sistema de bicicletas compartilhadas foram instaladas ao longo da Av. Boa Viagem, facilitando o deslocamento sustentável.',
  'news',
  NOW() - INTERVAL '1 week'
),
(
  '🏃 Corrida de Verão Recife: inscrições abertas',
  'A tradicional corrida de verão acontecerá dia 21/12 com percurso pela orla. Inscrições no site oficial até 18/12.',
  'news',
  NOW() - INTERVAL '3 days'
);
