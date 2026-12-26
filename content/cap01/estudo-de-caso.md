# Estudo complementar — quatro documentos de uma placa

Este estudo amplia o capítulo 1. Faça-o depois de ler a discussão sobre finalidade, informação e revisão. Você não precisa construir a placa no CAD para analisar os documentos. As posições e os diâmetros são dados de leitura, e serão retomados no estudo da placa do capítulo 4.

[Índice do apoio](../index.md) · [Ficha opcional de análise](ficha-p01.md)

## Documento A — Reconhecer a placa

Observe o primeiro documento. Ele identifica PL-01 e mostra uma forma com quatro aberturas. A imagem foi produzida para este livro como ilustração de reconhecimento; não é uma fotografia de um componente real.

![Documento A — registro visual](../assets/cap01/P01_A_registro_visual.png)

**Documento A.** Ilustração autoral sem escala para reconhecimento de PL-01. A cor não especifica material. Nenhuma espessura ou dimensão deve ser deduzida da imagem.

Esse registro ajuda a reconhecer a configuração geral entre componentes de aparência diferente. Entretanto, ele não informa largura, altura, diâmetro, material ou posição de montagem. Mesmo que você conte quatro aberturas, não poderá concluir suas medidas observando o tamanho em que a imagem aparece na página.

Uma fotografia teria outras possibilidades de informação, como registrar o estado aparente de uma superfície, mas também exigiria cuidados de interpretação. Uma fotografia sem referência dimensional e sem controle da tomada não é suficiente para determinar diretamente as dimensões do objeto. Direção de observação, distância e perspectiva afetam sua aparência.

O documento A não é inadequado por omitir medidas. Ele atende a uma finalidade limitada. Se a tarefa mudar de reconhecer para conferir dimensões, precisaremos de outro documento.

## Documento B — Descrever a geometria da face

O segundo documento informa a geometria plana original da face da placa: largura de 120 mm, altura de 80 mm e quatro furos de diâmetro 10 mm. Cada centro está a 15 mm das duas bordas mais próximas.

![Documento B — geometria da face](../assets/cap01/P01_B_dados_geometricos.png)

**Documento B.** Dados geométricos da face original de PL-01. A tabela localiza os centros em relação ao canto inferior esquerdo. É um documento didático de leitura, sem pretensão de substituir uma prancha completa para fabricação.

Leia a indicação `4 × Ø10` como quatro furos de diâmetro 10. As linhas que passam pelos centros ajudam a localizar os furos. A apresentação formal de linhas, cotas e chamadas será estudada ao longo do livro; por enquanto, o objetivo é reconhecer quais informações foram fornecidas.

O canto inferior esquerdo foi escolhido como referência local para a tabela. Os centros estão em (15,15), (105,15), (105,65) e (15,65). Esses pares indicam a posição horizontal e vertical em milímetros a partir dessa referência. Você não precisa construir um sistema de coordenadas para realizar a leitura; pode conferir a relação com as bordas.

Por exemplo, o centro inferior direito está a 105 mm da borda esquerda porque a largura total é 120 e seu afastamento da direita é 15: 120 − 15 = 105. Essa é uma conclusão calculada a partir de dados fornecidos. Já afirmar que a placa tem 5 mm de espessura seria acrescentar um dado sem fundamento.

B permite construir e conferir essa geometria plana. Ainda não informa espessura, material ou características dos furos além das indicadas. Por isso, a suficiência para um exercício de CAD 2D não equivale à suficiência para fabricar o componente completo.

## Documento C — Localizar a placa

O terceiro documento muda a pergunta. Em vez de detalhar os furos, apresenta a ocupação de PL-01 em uma bancada de 1000 × 600 mm. O retângulo de ocupação mede 120 × 80 mm e tem lados paralelos aos da bancada.

![Documento C — arranjo de localização](../assets/cap01/P01_C_arranjo.png)

**Documento C.** Arranjo didático em planta. O canto inferior esquerdo da ocupação de PL-01 fica a 200 mm da esquerda e a 100 mm da borda inferior da bancada. Furos e fixação não são representados.

Os afastamentos se referem a bordas e a um canto determinados. Dizer apenas “a placa fica a 200 mm” deixaria a referência ambígua: a distância poderia ser medida de outra borda ou até o centro da placa. Identificar a referência é parte da informação.

Neste arranjo, a ocupação da placa vai de 200 a 320 mm na direção horizontal e de 100 a 180 mm na vertical. Você pode obter esses limites somando as dimensões aos afastamentos. Eles ajudam a localizar o retângulo, mas não revelam a distribuição dos furos.

O documento C não mostra como a placa é fixada nem demonstra que a bancada foi dimensionada para alguma solicitação. Sua finalidade é comunicar posição e ocupação no espaço fornecido. Se o leitor precisar conferir os centros dos furos, continuará dependendo dos dados do componente.

## Documento D — Saber o que mudou

O quarto documento registra uma alteração. Na revisão 01, os afastamentos dos centros às bordas laterais passam de 15 para 20 mm. Permanecem o contorno de 120 × 80, os quatro diâmetros de 10 e os afastamentos de 15 mm às bordas inferior e superior.

![Documento D — alteração](../assets/cap01/P01_D_alteracao.png)

**Documento D.** Registro didático da alteração das duas colunas de furos. O estado revisado utiliza os dados de B que foram explicitamente preservados. O registro não constitui aprovação de fabricação ou montagem.

A coluna esquerda passa a ficar a 20 mm da esquerda. A coluna direita passa a ficar a 100 mm da esquerda, pois 120 − 20 = 100. As posições verticais continuam 15 e 65. O contorno não mudou, mas as relações dos furos com um elemento receptor podem ter mudado.

D não repete toda a descrição da placa. Neste conjunto didático, sua dependência de B está expressa. Para conferir a revisão 01, você precisa combinar a alteração com os dados preservados. Não deve aplicar apenas uma parte do registro nem considerar que um nome de arquivo mais recente garante conteúdo atualizado.

Uma revisão serve para distinguir estados de um documento. Seu registro e a identificação da folha serão aprofundados nos capítulos 9 e 10. Aqui, interessa reconhecer que um dado pode estar correto para o estado original e inadequado para a tarefa que exige a revisão seguinte.


## Compare as finalidades

Indique qual documento você consultaria para reconhecer a placa, descrever sua face, localizar sua ocupação na bancada e identificar uma alteração. Explique por que nenhum deles substitui automaticamente os demais. A ficha opcional ajuda a registrar essa análise; não integra o texto impresso.
