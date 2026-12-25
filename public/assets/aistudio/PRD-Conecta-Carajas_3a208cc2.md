# PRD — Conecta Carajás | OctoCommunity

**Versão:** 1.0.0 · **Idioma:** Português brasileiro · **Status:** Proposta inicial

## 1. Visão e objetivos

Plataforma comunitária para moradores, trabalhadores, comerciantes e prestadores de serviços da Serra dos Carajás, Pará, na região de atuação da Vale. Centralizar mobilidade, horários, agendamentos, gastronomia, indicações profissionais e comunicação comunitária, reduzindo a dispersão de informações em grupos de mensagens e processos manuais.

Conecta Carajás é o nome sugerido para a implantação local; OctoCommunity é o nome sugerido para o produto reutilizável, preparado para múltiplas comunidades e SaaS. A iniciativa é considerada independente, sem presumir vínculo institucional com a Vale.

## 2. Público e objetivos operacionais

- Consultar horários e itinerários de vans e ônibus.
- Reservar transporte para o aeroporto e controlar vagas e passageiros.
- Consultar partidas e chegadas de voos, quando houver fonte autorizada.
- Consultar bares, restaurantes, cardápios e horários de funcionamento.
- Reservar mesas e agendar serviços locais.
- Encontrar, indicar e avaliar profissionais.
- Centralizar avisos, eventos, classificados e contatos úteis.
- Permitir gestão descentralizada por operadores autorizados.
- Oferecer experiência web responsiva, mobile-first e PWA instalável.

## 3. Perfis e permissões

| Perfil | Responsabilidade |
|---|---|
| Superadministrador | Configuração global e gestão de comunidades |
| Administrador comunitário | Gestão local, aprovações e relatórios |
| Moderador | Publicações, denúncias e avaliações |
| Morador | Consultas, reservas, indicações e publicações |
| Trabalhador | Serviços conforme autorização |
| Visitante | Informações públicas |
| Gestor de transporte | Veículos, rotas, viagens e reservas |
| Motorista | Lista de passageiros e embarques autorizados |
| Comerciante | Estabelecimentos, horários, cardápios e reservas |
| Prestador | Perfil, agenda, propostas e atendimentos |
| Operador | Atendimento e operações delegadas |

Utilizar RBAC granular, múltiplos papéis por usuário e escopo por comunidade e estabelecimento. Autorizações devem ser verificadas no servidor.

## 4. Experiência do usuário

Página inicial com busca global, atalhos para transportes, aeroporto, restaurantes, bares, prestadores, agenda, classificados, eventos, avisos e telefones úteis. Navegação móvel: Início, Explorar, Reservas, Avisos e Perfil. Mostrar disponibilidade, próxima abertura, última atualização e origem das informações. Interface acessível, touch-friendly, com modo claro e escuro.

## 5. Requisitos funcionais

### RF-01 — Cadastro e autenticação

Cadastro por nome, telefone e e-mail; login por senha ou Google; recuperação de senha; autenticação em dois fatores; foto de perfil; dependentes autorizados; identificação do vínculo comunitário; aprovação quando necessária; usuários ativos, pendentes e bloqueados; termos de uso; política de privacidade; gestão de sessões e dispositivos.

### RF-02 — Vans e ônibus

- Cadastro de operadores, motoristas, veículos, placas, capacidade, acessibilidade e regras de bagagem.
- Rotas, pontos de embarque e desembarque, horários fixos e extraordinários, recorrência, dias de operação, tarifas e restrições de acesso.
- Busca por origem, destino, data, horário e quantidade de passageiros.
- Reserva individual ou para dependentes autorizados; disponibilidade em tempo real; confirmação, cancelamento e reagendamento.
- Lista de espera, liberação de vagas, check-in por QR Code, registro de não comparecimento e histórico.
- Alteração de motorista ou veículo, bloqueio de horários, avisos de atrasos e cancelamentos.
- Relatórios de ocupação e exportação autorizada de passageiros em PDF e Excel.

Fluxo: consultar viagem → selecionar passageiros → validar capacidade e elegibilidade → confirmar reserva → notificar → embarcar → concluir. Quando lotado, oferecer lista de espera.

### RF-03 — Aeroporto e viagens

Painel de partidas e chegadas; transfer de ida e retorno; acompanhamento de situação do voo; alertas de alterações; caronas voluntárias; bagagens; lembretes e contatos úteis. Recomendar horários de vans considerando antecedência de embarque e tempo de deslocamento configuráveis. Informações de voos por API autorizada ou cadastro manual com fonte e data de atualização. Não presumir integração com companhias aéreas ou Vale.

### RF-04 — Bares, restaurantes e alimentação

Cadastro de nome, logomarca, fotos, descrição, categoria, localização, telefone, WhatsApp, horários por dia, intervalos, feriados, cardápio digital, preços, formas de pagamento, delivery, retirada, capacidade, promoções e eventos. Exibir aberto/fechado e próxima abertura conforme fuso local e exceções.

Reservas de mesas por data, horário e quantidade de pessoas; confirmação manual ou automática; capacidade, lista de espera, cancelamento, eventos, histórico e contato para pedidos pelo WhatsApp.

### RF-05 — Guia de prestadores de serviços

Categorias: elétrica, hidráulica, climatização, informática, segurança eletrônica, pintura, mecânica, beleza, jardinagem, limpeza, fretes, manutenção, cuidados de animais, aulas e fotografia.

Perfil profissional com especialidades, área de atendimento, portfólio, certificações, disponibilidade, preços indicativos, contatos autorizados, avaliações e selo de verificação quando aplicável.

Fluxo: selecionar categoria → escolher profissional ou publicar solicitação → descrever necessidade e anexar fotos → receber orçamentos → aprovar proposta → agendar → acompanhar execução → concluir e avaliar.

Moradores podem indicar profissionais; o indicado pode assumir seu cadastro após validação. Não publicar dados pessoais de terceiros sem autorização. Diferenciar avaliações de serviços efetivamente concluídos.

### RF-06 — Central de agendamentos

Agenda unificada para transportes, restaurantes, serviços e eventos; visualização diária, semanal e mensal; filtros, histórico, lembretes, reagendamentos, cancelamentos e exportação ICS. Integração opcional com Google Calendar e Outlook.

### RF-07 — Comunidade e mural

Publicações, comentários, reações, anexos, busca, compartilhamento via WhatsApp, grupos temáticos, avisos fixados, denúncias, moderação, visibilidade e validade. Categorias: avisos, recomendações, achados e perdidos, caronas, classificados, doações, empregos, eventos, sugestões e enquetes.

### RF-08 — Classificados

Compra, venda, troca e doação de produtos; categorias, fotos, descrição, preço, conservação, contato autorizado e expiração. Inicialmente apenas divulgação, sem intermediação financeira.

### RF-09 — Eventos e lazer

Calendário, atividades esportivas, culturais, festas, cursos e oficinas; inscrição, limite de participantes, lista de espera e check-in QR Code. Futuramente, reserva de quadras, salões e outros espaços mediante autorização.

### RF-10 — Guia de serviços essenciais

Diretório de saúde, segurança, educação, comércio, transporte, administração, manutenção, turismo autorizado, emergências e utilidades. Contatos oficiais com fonte, data de atualização e validação administrativa.

### RF-11 — Notificações

Notificações internas, Web Push, e-mail, WhatsApp Business API e SMS opcional. Preferências por usuário e categoria. Eventos: confirmação, lembrete, vaga liberada, atraso, cancelamento, orçamento, aviso comunitário e avaliação. Registrar tentativas, falhas e reenvios sem duplicidade.

### RF-12 — Atendimento comunitário

Solicitações, sugestões, reclamações, denúncias, correções de horários e inclusão de profissionais ou estabelecimentos. Protocolo, mensagens, status e histórico. Encaminhamento institucional somente mediante parceria autorizada.

### RF-13 — Administração

Dashboard com usuários, reservas, ocupação, estabelecimentos, prestadores, atendimentos e eventos. Gestão de comunidades, permissões, aprovações, rotas, horários, reservas, categorias, moderação, notificações, banners, relatórios, exportações, auditoria, backup, restauração, integrações e feature flags.

## 6. Motor centralizado de agendamentos

Compartilhar mecanismos de disponibilidade, capacidade, reservas, notificações, calendário e auditoria entre os módulos, mantendo regras específicas de cada domínio.

```mermaid
flowchart TD
  T[Transportes] --> M[Motor de agendamentos]
  R[Restaurantes] --> M
  P[Prestadores] --> M
  E[Eventos] --> M
  M --> C[Capacidade e recursos]
  M --> N[Notificações]
  M --> A[Agenda e auditoria]
```

Estados previstos: solicitada, provisória, confirmada, lista de espera, cancelada, expirada, embarcada/em atendimento, concluída e não compareceu. Aplicar transições válidas conforme o tipo de reserva.

| Código | Regra de negócio |
|---|---|
| RN001 | Não exceder capacidade disponível |
| RN002 | Impedir duplicidade por passageiro e viagem |
| RN003 | Configurar antecedência mínima |
| RN004 | Configurar prazo de cancelamento |
| RN005 | Oferecer lista de espera quando lotado |
| RN006 | Liberar vagas canceladas ou expiradas |
| RN007 | Considerar feriados e horários especiais |
| RN008 | Bloquear recursos indisponíveis |
| RN009 | Auditar alterações |
| RN010 | Permitir recorrência com validação de cada ocorrência |
| RN011 | Impedir conflitos de agenda do recurso |
| RN012 | Usar transações e bloqueios para concorrência |
| RN013 | Validar elegibilidade e autorização |
| RN014 | Permitir dependentes autorizados |
| RN015 | Notificar alterações relevantes |
| RN016 | Configurar política de não comparecimento |
| RN017 | Expirar reservas provisórias |
| RN018 | Garantir idempotência de operações |

## 7. Arquitetura tecnológica proposta

Monólito modular com API REST, preparado para cPanel, VPS ou Docker. Selecionar versões suportadas e compatíveis no início do desenvolvimento.

| Camada | Tecnologia |
|---|---|
| Backend | Laravel / PHP 8.3+ compatível |
| Frontend | Vue 3, Inertia.js, TypeScript, Tailwind CSS |
| Banco | MySQL 8 ou MariaDB compatível |
| Autenticação | Laravel Sanctum, OAuth Google |
| RBAC | Spatie Laravel Permission |
| PWA | Manifest, Service Worker, Web Push |
| API | REST versionada, OpenAPI/Swagger |
| Cache e filas | Redis ou database |
| Storage | Local privado ou S3 compatível |
| Mapas | Leaflet e OpenStreetMap |
| Calendário | FullCalendar |
| Exportação | Dompdf e Laravel Excel |
| Testes | Pest/PHPUnit e Playwright |
| CI/CD | GitHub Actions |

```mermaid
flowchart TD
  U[Web / Mobile / PWA] --> F[Vue / Inertia / Tailwind]
  F --> B[Laravel / API REST]
  B --> D[Domínios modulares]
  D --> DB[(MySQL)]
  D --> Q[Cache e filas]
  D --> S[Storage privado]
  D --> I[Integrações autorizadas]
```

## 8. Modelo de dados preliminar

| Domínio | Entidades |
|---|---|
| Identidade | users, profiles, roles, permissions, dependents |
| Comunidades | communities, community_members, locations |
| Transporte | vehicles, drivers, routes, route_stops, trips |
| Aeroporto | airports, flights, airport_transfers |
| Reservas | bookings, booking_items, passengers, waiting_lists |
| Disponibilidade | resources, schedules, availability, exceptions |
| Comércio | establishments, business_hours, menus, menu_items |
| Prestadores | providers, specialties, provider_services |
| Atendimento | service_requests, quotations, service_orders |
| Reputação | reviews, recommendations |
| Comunidade | posts, comments, reactions, groups |
| Classificados | listings, listing_images, categories |
| Eventos | events, event_registrations |
| Suporte | tickets, ticket_messages |
| Notificações | notifications, push_subscriptions |
| Administração | settings, audit_logs, integrations |
| Financeiro futuro | payments, transactions, refunds |

Aplicar community_id onde pertinente, chaves estrangeiras, índices compostos, restrições de unicidade e isolamento de dados. Registrar horários em UTC e apresentar no fuso America/Belem.

## 9. API REST preliminar

| Método | Endpoint |
|---|---|
| POST | `/api/v1/auth/login` |
| GET | `/api/v1/routes` |
| GET | `/api/v1/trips` |
| GET | `/api/v1/trips/{id}/availability` |
| POST | `/api/v1/bookings` |
| GET | `/api/v1/bookings/me` |
| POST | `/api/v1/bookings/{id}/cancel` |
| POST | `/api/v1/bookings/{id}/check-in` |
| GET | `/api/v1/flights` |
| GET | `/api/v1/establishments` |
| GET | `/api/v1/providers` |
| POST | `/api/v1/service-requests` |
| GET | `/api/v1/calendar` |
| GET | `/api/v1/posts` |
| GET | `/api/v1/events` |
| GET | `/api/v1/notifications` |

Documentar autenticação, autorização, paginação, filtros, erros, validação, idempotência e limites de requisições.

## 10. Segurança e LGPD

HTTPS, RBAC, MFA administrativo, proteção CSRF/XSS/SQL Injection, rate limiting, validação de uploads, criptografia de dados sensíveis, auditoria, retenção, direitos dos titulares, backups, visibilidade controlada, isolamento entre comunidades, moderação, gestão de segredos e monitoramento. Listas de passageiros e documentos devem ser privados e acessíveis apenas a operadores autorizados. Não divulgar rotas industriais restritas ou credenciais. Reservas não equivalem a autorização de entrada em áreas controladas.

## 11. Requisitos não funcionais

| Requisito | Meta inicial proposta |
|---|---|
| Disponibilidade | 99,9% mensal |
| API | p95 inferior a 500 ms em carga nominal |
| Interface | LCP até 2,5 s em condições adequadas |
| Acessibilidade | WCAG 2.2 AA |
| Idioma e moeda | pt-BR / BRL |
| Fuso | America/Belem |
| Backup | Diário, automatizado |
| RPO / RTO | Até 24 h / 4 h |
| Compatibilidade | Navegadores modernos, mobile-first |
| Escalabilidade | Múltiplas comunidades |
| Documentação | Técnica, administrativa e operacional |

PWA: instalação, ícones, splash screen, cache de informações públicas, consulta offline de reservas próprias previamente sincronizadas com proteção adequada, indicador offline, última atualização e sincronização posterior. Novas reservas somente são confirmadas pelo servidor. Limpar dados privados locais no logout.

## 12. Integrações

| Integração | Prioridade |
|---|---|
| Google OAuth, SMTP, Web Push | Alta |
| WhatsApp Business API | Alta, condicionada à disponibilidade e autorização |
| OpenStreetMap | Alta |
| Google Calendar / ICS | Média |
| API de voos | Média, condicionada à fonte autorizada |
| S3 e monitoramento de erros | Média |
| ASAAS / Mercado Pago | Futura |

Não presumir acesso a sistemas internos da Vale. Validar custos, licenças, limites e requisitos de privacidade.

## 13. Sustentabilidade financeira

Acesso gratuito para moradores e cadastro básico gratuito de prestadores. Futuramente: perfis premium opcionais, anúncios identificados, planos comerciais, taxas de eventos, pagamentos online, licenciamento SaaS e patrocínios autorizados. Não manipular avaliações ou restringir informações essenciais em razão da monetização.

## 14. Roadmap

Estimativa preliminar de 16 semanas, dependente da equipe, levantamento local e integrações.

| Período | Entrega |
|---|---|
| Semanas 1–2 | Planejamento e levantamento |
| Semanas 2–4 | Core, autenticação e RBAC |
| Semanas 4–7 | Transportes e reservas |
| Semanas 7–9 | Restaurantes |
| Semanas 8–11 | Prestadores |
| Semanas 10–12 | Comunidade |
| Semanas 11–13 | PWA e integrações |
| Semanas 13–15 | Testes e auditoria |
| Semanas 15–16 | Implantação piloto |

### MVP

Cadastro, autenticação, permissões, dashboard, guia essencial, vans, rotas, horários, reservas de transporte, transfer aeroporto, guia gastronômico, cadastro e indicação de prestadores, agenda centralizada, avisos, PWA e administração.

### Fase 2

Reservas de mesas, orçamentos e agendamentos profissionais, avaliações verificadas, classificados, caronas, eventos, QR Code, lista de espera automática, calendários externos e WhatsApp.

### Fase 3

Voos automatizados, rastreamento autorizado, PIX, planos comerciais, chat, espaços comunitários, expansão multicomunidade, aplicativo nativo se necessário e IA.

## 15. Inteligência artificial futura

Carajás AI poderá responder sobre próximas vans, vagas, restaurantes abertos, profissionais, eventos e horários de transfer adequados ao voo. Consultar dados cadastrados, informar quando estiverem desatualizados, respeitar permissões e pedir confirmação antes de realizar operações.

## 16. Indicadores de sucesso

Metas sugeridas para os primeiros 90 dias, sujeitas à validação da linha de base.

| KPI | Meta |
|---|---|
| Adesão do público elegível | 50% |
| Usuários ativos mensais | 60% dos cadastrados |
| Reservas digitais | 70% dos operadores participantes |
| Estabelecimentos cadastrados | 80% dos elegíveis |
| Satisfação | Acima de 85% |
| Avaliação média | Acima de 4,2/5 |
| Redução de não comparecimento | 25% |
| Conflitos de reservas | Zero |
| Exposição indevida de dados | Zero |

## 17. Critérios de aceitação e produção

- [ ] Cadastro, autenticação, recuperação e permissões testados.
- [ ] Rotas, veículos, horários e reservas funcionais.
- [ ] Teste concorrente da última vaga sem excesso de capacidade.
- [ ] Cancelamento libera vaga e impede duplicidades.
- [ ] Horários de estabelecimentos respeitam feriados e exceções.
- [ ] Cadastro e indicação de prestadores funcionais.
- [ ] Agenda, administração e notificações funcionais.
- [ ] PWA instalável e comportamento offline validado.
- [ ] Testes automatizados dos fluxos críticos e isolamento entre comunidades.
- [ ] Auditoria de segurança e privacidade.
- [ ] Backup e restauração efetivamente testados.
- [ ] Documentação de instalação, API e manuais.
- [ ] Termos de uso e política de privacidade revisados.
- [ ] Homologação com usuários e operadores locais.

## 18. Identidade visual

**Conecta Carajás — Powered by OctoCommunity**

*S​​ua comunidade. Seus serviços. Tudo conectado.*

| Cor | Hex |
|---|---|
| Verde floresta | #087D65 |
| Azul conexão | #1677C8 |
| Âmbar | #D97706 |
| Grafite | #0F172A |
| Neutro | #F1F5F9 |

Identidade inspirada na floresta, na serra e na integração comunitária, sem reproduzir marca corporativa da Vale. Alternativas de nome: Carajás Hub, Carajás Digital, Viva Carajás, Carajás 360, OctoConnect e Minha Carajás.

## 19. Pendências e dependências

Validar população elegível, operadores, horários e rotas reais, estabelecimentos, regras de acesso, responsáveis por atualizar informações, políticas de cancelamento, orçamento, infraestrutura, parcerias e fontes de dados. Definir responsável pelo tratamento de dados e pela moderação. Nome, arquitetura, metas e cronograma são propostas, não decisões homologadas. Nenhum horário ou estabelecimento fictício deve ser publicado como real.

## 20. Definição do produto

Superaplicativo comunitário modular que integra mobilidade, gastronomia, comércio, serviços, agendamentos e convivência, com primeira implantação na Serra dos Carajás e possibilidade de expansão para outras comunidades. Priorizar utilidade cotidiana, confiabilidade das informações, simplicidade e segurança antes de ampliar o escopo.
