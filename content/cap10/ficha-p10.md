# P10 — Ficha de revisão e entrega

## Objetivo e entradas

Revisar a placa D10-PL01 conforme a solicitação R01; entregar documentos coerentes e evidências das correções.

- Pedido: [SOLICITACAO_R01.md](../arquivos/cap10/entradas/SOLICITACAO_R01.md).
- Fonte recebida: [D10-PL01_R01.dxf](../arquivos/cap10/entradas/D10-PL01_R01.dxf).
- Relação recebida: [MANIFESTO_RECEBIDO.json](../arquivos/cap10/entradas/MANIFESTO_RECEBIDO.json).
- PDF recebido: [folha para revisão](../arquivos/cap10/pdf/P10_pacote_recebido_D10-PL01_R01.pdf).

No pacote digital, o PDF recebido está na pasta `cap10/pdf`. O manifesto fica em `cap10/entradas` e aponta para esse PDF por um caminho relativo. Não confunda a entrada com a entrega corrigida dos autores.

## Execução

1. Preserve as entradas e crie cópia de trabalho. Leia o pedido antes de editar.
2. Registre os dados esperados: contorno, centros, diâmetros, escala, código, revisão e situação de uso.
3. Examine fonte, PDF e relação de arquivos. Registre separadamente cada divergência e sua evidência.
4. Corrija somente o necessário. Meça novamente as entidades e examine as informações relacionadas.
5. Atualize o histórico de revisão, identificação, nome do responsável e data reais da atividade. Mantenha explícito o caráter didático.
6. Salve a fonte e gere um novo PDF no LibreCAD em A4 horizontal, 1:2.
7. Reabra o PDF gerado; compare geometria, cotas, histórico e legenda com a fonte salva.
8. Atualize a relação dos arquivos e confira o pacote a partir da pasta de entrega.

## Registro preenchível

Aluno: __________ Data: __________ LibreCAD/versão: __________

| ID | Arquivo e parte | Evidência encontrada | Critério/pedido | Ação realizada | Nova conferência e resultado | Situação |
|---|---|---|---|---|---|---|
| I01 | | | | | | |
| I02 | | | | | | |
| I03 | | | | | | |
| I04 | | | | | | |

Ocorrências adicionais ou dúvidas sem decisão: __________

## Entrega

Na pasta final do estudante: D10-PL01_R01.dxf, D10-PL01_R01.pdf, relação de entrega e relatório. A relação pode ser tabela em texto; não é preciso dominar JSON.

Campos da relação: documento, revisão, folha, unidade, escala, nomes/caminhos dos dois arquivos e situação de uso.

## Critérios de aceitação

- Contorno 120 × 80 mm; centros locais (20,15), (95,15), (95,65), (20,65), todos com raio 5.
- Sete indicações dimensionais: 20, 95, 120; 15, 65, 80; 4× Ø10. Geometria e origens das cotas conferidas, sem substituir valores para esconder divergências.
- Eixos coerentes; quatro circunferências, sem cópia indevida.
- Identificação D10-PL01, revisão 01, folha 1 de 1, mm e escala 1:2 coerentes entre os documentos.
- Tabela mantém emissão 00 e registra alteração 01 com parte, descrição, responsável e data.
- PDF A4 horizontal, uma página; largura física de representação 60 mm e altura 40 mm; conferir pelo procedimento do capítulo 9.
- Relatório apresenta problema, ação e evidência posterior, distinguindo verificação própria e aprovação por terceiro.

## Extensão R02

Mudar somente a coluna esquerda para x = 25. Manter coluna direita x = 95, linhas y = 15/65, quatro Ø10 e contorno 120 × 80. Elaborar plano das informações afetadas e entregar R02 separadamente. Preservar R01.
