# Feedback dos Sócios Fundadores

Desde 18/12/2026. A oferta de lançamento dá 50% de desconto vitalício a 30 assinaturas do Essencial e do Profissional (`apps/web/utils/fundadores.ts`). A única contrapartida é o fundador dar o feedback das análises que fizer. Este documento explica o que se pergunta, por quê, e como um apontamento vira correção ou regra.

Ao cliente, desde 20/12/2026, o nome é **Membro Fundador**; no código, nas colunas e na API continua "socio".

## Como se entra (desde 20/12/2026)

Até 20/12/2026 a vaga era reservada por e-mail, antes de assinar. O e-mail atrapalhava a captação, e virou assinatura direta:

1. A faixa de fundadores de `/conheca` tem um botão por plano ("Membro Fundador no Essencial · R$ …"), no ciclo do alternador. Ele leva a `/assinar?plano=…&ciclo=…&fundador=1`.
2. Sem sessão, o `/assinar` manda ao cadastro, que mostra o preço com desconto, a contagem de vagas e uma **segunda caixa obrigatória**: a autorização LGPD (`TEXTO_AUTORIZACAO_FUNDADOR` em `apps/web/shared/fundadores.ts`). Ela viaja no cookie `ld_autorizacao_fundador`, como o aceite dos Termos.
3. Quem já tem conta (login, Google, sessão aberta) chega ao `/assinar` sem o cookie e é mandado a `/membro-fundador`, que pede a mesma autorização e volta ao `/assinar`.
4. Com o cookie, o `/assinar` grava a autorização em `terms_acceptances` (`version = fundador-2026-12-20`, `via = fundador`, IP e user-agent) e abre o checkout com o código promocional **LIDIMUS001** aplicado (`discounts`). O cupom por trás dele tem 50%, `forever`, 30 resgates e vale só nos produtos Essencial e Profissional. A sandbox (área restrita) tem um LIDIMUS001 próprio, igual. O código vem de `stripeFundadorCodigo` (env `STRIPE_FUNDADOR_CODIGO`, padrão LIDIMUS001).
5. A primeira fatura paga (`invoice.paid`, `subscription_create`) com `fundador=1` na metadata **e desconto de fato na fatura** dá a menor vaga livre (`marcarFundador` em `server/lib/vagasFundador.ts`). O e-mail de boas-vindas diz o número. Com Pix, isso acontece quando o dinheiro cai, não quando o checkout fecha.
6. Desistiu no Stripe: volta a `/membro-fundador?…&checkout=cancelado`, e não à tela de assinatura comum, que cobraria o preço cheio.

**Vagas restantes** (`GET /api/fundador/vagas`, pública): a menor entre 30 menos as organizações marcadas e os resgates que o cupom ainda aceita no Stripe. As duas contam porque uma org pode ser marcada à mão (Admin → Clientes) sem resgatar o cupom, e um resgate pode existir sem marcação. Em 19/12/2026 uma org de teste foi marcada à mão como nº 1 e segurou uma vaga até ser desmarcada em 20/12/2026. Cache de 30 s no servidor; a landing pergunta a cada 30 s. Sem resposta do Stripe, a página mostra a contagem do banco (não "esgotado"), e o checkout recusa com aviso. Código desativado no painel = oferta fechada, e a faixa passa a dizer que as vagas foram ocupadas.

A marcação manual pelo admin (**Clientes → + Fundador**) continua existindo, para vaga dada fora do checkout. Quem já é fundador passa no checkout mesmo com a contagem zerada, porque a vaga dele já está entre as 30.

## Quem vê

Só organizações marcadas como fundadoras (`organizations.socio_fundador_numero`, vaga de 1 a 30). A marcação vem do pagamento com o cupom ou do admin, em **Clientes → + Fundador**. Quem decide o acesso é `server/lib/socioFundador.ts`; esconder a interface não protege nada, porque as rotas recusam do mesmo jeito.

- Quem é **somente consulta** não avalia (mesma regra do corretor de leitura).
- Só relatórios **de matrícula** e **concluídos**. Croqui, memorial KML e detector ficam para depois.
- Não há cobrança automática da contrapartida (decisão de 18/12/2026). O fundador vê o que falta avaliar em **Conta → Sócio Fundador**, e o admin vê a taxa de cada um em **/admin/feedback**. Nada é bloqueado.

## O que se pergunta, e por quê

### Avaliação geral (`relatorio_avaliacoes`)

| Pergunta | Para quê |
|---|---|
| Você usaria este relatório para decidir? (sim / com ajustes / não) | A métrica-mãe. O PRODUCT.md define sucesso como confiar no relatório o bastante para decidir. É a resposta que faz o relatório contar como avaliado. |
| Quanto tempo ele poupou? (opcional) | Mede o valor entregue. |
| Comentário (opcional) | O que não cabe num item. |

### Apontamento por item (`relatorio_apontamentos`)

A bandeira ao lado de cada item do relatório abre o diálogo. Ela aparece no cabeçalho, no imóvel, em cada proprietário e promitente, na conclusão, em cada bloco da análise, em cada ato, em cada ônus e na autenticidade. As perguntas:

| Campo | Para quê |
|---|---|
| Onde (seção + referência) | Vem do botão. O servidor copia **do job** o que o relatório mostrou ali (`valor_relatorio`); o navegador só diz o lugar. |
| O que está errado (categoria) | Decide para qual parte do sistema o caso vai. A lista muda conforme o lugar (`categoriasDoLugar`). |
| Como deveria estar | É o valor esperado do caso de regressão. |
| Trecho da matrícula (opcional) | É a prova, porque o PDF é apagado depois da leitura. Separa erro de leitura de erro de interpretação. |
| Impacto | Define a prioridade: muda a conclusão, dado errado sem mudar a conclusão, ou detalhe. |
| Acontece em outras matrículas? | **Separa correção pontual de regra nova** (padrão de cartório, prática regional, norma da CGJ). |
| Fundamento (opcional) | Lei, provimento, item das NSCGJ. Alimenta a base legal e a skill jurídica. |

O `contexto` da avaliação também é copiado pelo servidor: matrícula, cartório, páginas, risco, integridade, as correções do corretor de leitura e o **texto lido do documento**. Com isso o caso se reproduz depois que o job mudar ou sumir.

A taxonomia inteira (categorias, destinos, impacto, status) mora em `packages/db/src/feedback.ts`, usada pela tela e pelo servidor. As colunas são texto, não `pgEnum`, porque a lista vai mudar com o uso.

## Do apontamento à regra

1. **Triagem** (`/admin/feedback`). Confira o apontamento contra o texto lido ("Texto lido do documento", carregado sob demanda), corrija a categoria se for preciso e defina o **destino**. A sugestão vem da categoria.

   | Categoria | Destino provável | Onde se corrige |
   |---|---|---|
   | Leitura errada | `leitura` | OCR, corretor de leitura (`packages/revisao`), decimais |
   | Falta ato / ato inexistente | `parser` | módulo Code do lidimus-OCR (`scripts/n8n-parser-*-correcao.mjs`) |
   | Tipo ou status do ato | `classificador` | classificação de atos no Juridico e no Doc (`scripts/n8n-parser-classificacao-correcao.mjs`) |
   | Titularidade, ônus omitido, alerta indevido, risco | `juridico` | skill `analise-juridica.md` e prompt |
   | Fundamentação | `rag` | `rag/` (escreve só com `--confirmar-producao`) |
   | Dados do imóvel | `extracao` | extração no Juridico e no Doc |
   | Incompleta indevida | `integridade` | portão de integridade (skill §0 e parser) |
   | Redação | `redacao` | lidimus-Doc ou a tela |

2. **Caso de regressão** (status `virou_caso`). O apontamento procede. O texto lido e o valor esperado ficam guardados e entram no corpus que mede cada correção ("N iguais, M mudaram, todos para melhor"), como nas correções de 15/09 e 26/09/2026. O script de export do corpus é da fase 2.
3. **Correção**:
   - n8n: publique nó a nó, com autorização do usuário (CLAUDE.md → n8n);
   - regra jurídica: `.claude/skills/tradutor-matriculas-analise-juridica` e a cópia em `apps/web/server/assets/skills/`, com a data e a matrícula que a motivaram.
4. **Fechar o ciclo** (status `corrigido` ou `nao_procede`). Preencha **Correção** (commit, execução ou script) e **Resposta ao fundador**: ele lê esse texto na Conta e no próprio relatório. A nota interna nunca sai do admin.

Um apontamento só pode ser corrigido ou retirado pelo fundador enquanto está `novo`. Depois da triagem ele é prova do caso.

## Rotas

- `GET|PUT /api/jobs/:id/avaliacao`, `POST /api/jobs/:id/apontamentos`, `PATCH|DELETE /api/apontamentos/:id`
- `GET /api/fundador` (Conta → Sócio Fundador e lembrete na central de ferramentas)
- Admin: `POST /api/admin/clients/:orgId/fundador`, `GET /api/admin/feedback`, `PATCH /api/admin/feedback/:id`, `GET /api/admin/feedback/:id/texto`

## Pendências

- **Fase 2**: visão "Padrões" (categoria × cartório × tipo de ato, destacando o que tem "acontece em outras matrículas" em 3 ou mais organizações), export do corpus, e-mail ao fundador quando o apontamento é corrigido, selecionar o trecho direto no texto lido e profissão no perfil.
- **LGPD: resolvida em 20/12/2026 para quem entra pelo site.** A autorização é pedida na adesão (passo 2 ou 3 acima) e registrada antes do pagamento, e a Política ganhou a finalidade, a retenção e o cookie. O texto é o da minuta, sem revisão jurídica, com "Membro Fundador" e uma correção: a minuta prometia excluir os dados "quando ele deixar a oferta", e desmarcar o fundador não apaga nada; ficou "a pedido do Membro Fundador ou junto com a conta". Se um dia a saída da oferta apagar as avaliações, o texto e a Política podem voltar a prometer isso, com versão nova.
- **Fundadores marcados à mão não dão a autorização.** Quem assina pelo botão passa por `/membro-fundador` e autoriza; quem for marcado por outro caminho precisa dar a autorização antes de avaliar. (A nº 1 marcada à mão em 19/12/2026 era teste e foi desmarcada em 20/12/2026; nenhuma fundadora real ficou sem autorização.)
