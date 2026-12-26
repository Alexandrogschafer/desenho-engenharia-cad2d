# Aprofundamento — Construção de quatro furos por referências

**Retome depois do capítulo 4.** Este é o roteiro anterior da placa com quatro furos; não corresponde à placa central exigida no capítulo 2.


Apoio ao capítulo 2 do livro **Desenho de engenharia em CAD 2D**.

Referência de preparação: LibreCAD v2.2.1.5, interface em português, Windows, conforme informações do autor. **Roteiro em preparação para teste integral:** as instruções foram preservadas da redação desenvolvida, mas ainda não foram todas executadas nessa versão. A captura inicial é real; capturas das operações continuam pendentes.

[Índice dos apoios](../index.md) · [Arquivos e referências](arquivos.md) · [Ficha P02](ficha-p02.md)

## Posicione os furos

Para localizar os furos, usaremos cada canto da placa como uma referência temporária. O zero relativo precisa ser reposicionado **antes de cada círculo**; não suponha que ele permaneça no canto depois de outra operação.

Para o primeiro furo:

1. Encerre a operação de linhas.
2. Acione **Definir posição do zero relativo** (*Set relative zero position*).
3. Use a captura de **extremidade** para selecionar exatamente o canto inferior esquerdo da placa. A aproximação visual do mouse não substitui a captura.
4. Selecione a ferramenta de círculo por centro e raio. Quando ela solicitar o centro, informe `@15,15` e confirme.
5. Quando solicitar o raio, informe **5**. Encerre a operação antes de preparar o próximo furo.

Repita o procedimento para os demais cantos, reposicionando o zero relativo no canto indicado e usando a entrada correspondente:

| Furo | Canto em que definir o zero relativo | Entrada relativa do centro | Raio |
|---|---|---|---|
| Inferior esquerdo | Inferior esquerdo | `@15,15` | 5 mm |
| Inferior direito | Inferior direito | `@-15,15` | 5 mm |
| Superior direito | Superior direito | `@-15,-15` | 5 mm |
| Superior esquerdo | Superior esquerdo | `@15,-15` | 5 mm |

Observe os sinais: a partir de cada canto, o deslocamento deve apontar para o interior da placa. A captura de extremidade identifica o canto; o comando de definição do zero relativo estabelece a referência; a entrada com `@` fornece o deslocamento até o centro. São funções diferentes.

Leia a informação solicitada pela ferramenta antes de digitar. Se ela pedir raio, o valor é 5; se estiver usando outra ferramenta que peça diâmetro, o valor correspondente é 10. Essa distinção evita um erro comum: inserir o diâmetro no campo de raio e produzir um furo duas vezes maior.

Os quatro círculos devem estar inteiramente dentro do contorno. Furos aparentemente alinhados podem estar em posições diferentes das previstas. Por isso, a aparência da figura é apenas a primeira inspeção.

### Se o círculo aparecer no lugar errado

Interrompa a repetição e examine a referência usada. Um valor correto aplicado a uma referência diferente produz uma posição diferente. Antes de tentar outro centro, verifique:

| O que aconteceu | O que conferir primeiro |
|---|---|
| O círculo foi para perto da origem absoluta | A entrada do centro continha o símbolo `@`? |
| O círculo apareceu perto do furo anterior | O zero relativo foi redefinido no canto indicado antes do novo círculo? |
| O centro ficou para fora da placa | Os sinais conduzem ao interior da placa a partir daquele canto? |
| O deslocamento parece correto, mas há uma pequena diferença | O canto foi selecionado por captura de extremidade ou por aproximação? |
| O tamanho do círculo ficou incorreto | O valor foi informado na etapa de raio e corresponde à metade do diâmetro? |

Essas situações são pistas de diagnóstico, não provas únicas da causa. Consulte a solicitação ativa e as propriedades da entidade para confirmar o que ocorreu. Remova ou corrija a ocorrência equivocada antes de continuar, evitando círculos duplicados.

### Centro e borda respondem a perguntas diferentes

Para localizar o furo, informamos o centro. Para definir seu tamanho, informamos raio ou diâmetro, conforme a ferramenta. No primeiro círculo, o centro a 15 mm das bordas inferior e esquerda e o raio de 5 mm resultam em uma distância de 10 mm entre sua borda mais próxima e a borda esquerda da placa. Portanto, dizer que o centro está a 15 mm da borda não equivale a dizer que existe uma faixa livre de 15 mm entre o furo e o contorno.

![Figura 2.4 Centro raio e distância até a borda](../assets/cap02/P02_centro_e_borda.png)

**Figura 2.4.** A distância de 15 mm localiza o centro; os 5 mm definem o raio; os 10 mm restantes correspondem à faixa entre a borda do círculo e o contorno. As indicações são explicativas e não constituem um modelo completo de cotagem.

Não é necessário apagar uma circunferência para conferir seu raio. Selecione a entidade e consulte suas propriedades ou use a ferramenta de informação apropriada. Ao inspecionar o centro, verifique se a entidade selecionada é o círculo pretendido e evite confirmar alterações acidentais nos campos.

As quatro inserções repetidas tornam explícita a relação entre centro e tamanho. Posteriormente, recursos de cópia e simetria poderão reduzir esse trabalho. A escolha de uma estratégia mais rápida deverá preservar os mesmos dados geométricos.

## Como usar este apoio

Consulte o procedimento necessário, execute no seu arquivo de trabalho e volte aos critérios de conferência do capítulo. Não substitua a tentativa pelo arquivo de referência. Registre a versão do programa e o ponto em que precisou de ajuda.
