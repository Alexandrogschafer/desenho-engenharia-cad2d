# Atividades complementares — capítulo 3

Este material reúne questões de fechamento, aprofundamentos e orientações de entrega relacionados ao capítulo 3. Consulte os conceitos e os dados desenvolvidos no livro antes de realizar as atividades. Preserve os arquivos recebidos e consulte as referências após sua tentativa.

## Aprofundamento — revise um arquivo que parece correto

Depois de concluir e conferir seu perfil, faça esta atividade de diagnóstico. Ela é uma retomada complementar: se ainda houver dificuldade com as capturas, retome-a depois do capítulo 4. Abra uma cópia de `P03_para_revisar.dxf`, na pasta de exercícios do capítulo. O arquivo deveria atender aos mesmos dados do exemplo orientado, mas contém **duas divergências intencionais**. Seu objetivo é encontrá-las sem consultar as notas dos autores.

Primeiro faça uma inspeção visual e registre sua hipótese. Depois examine o fechamento dos quatro encontros, os centros dos arcos e furos, os raios e as direções dos segmentos. Para cada divergência, registre localização, valor esperado, valor encontrado e método utilizado.

Produza `P03_corrigido.dxf`. Você pode reconstruir a entidade incorreta usando os dados e as capturas já estudados. Não acrescente um pequeno segmento para disfarçar uma lacuna: o segmento original deve chegar ao ponto previsto e preservar seu comprimento.

Depois da correção, repita as verificações afetadas. Ajustar a posição de uma circunferência exige conferir tanto seu centro quanto seu raio; reconstruir uma linha exige conferir os dois extremos. A correção não se encerra quando a imagem parece melhor.

## Aprofundamento — resolva uma nova condição

Como exercício de autonomia, a realizar após dominar o exemplo orientado, um segundo perfil terá comprimento total de **180 mm**, altura de **80 mm** e extremidades semicirculares de **raio 40 mm**. Haverá dois furos de **diâmetro 16 mm**, cada um concêntrico à extremidade correspondente.

Antes de construir, determine a distância entre centros, o comprimento dos segmentos retos, a altura das linhas auxiliares e o raio dos furos. Registre os dados na ficha. Escolha um ponto inicial livre e adapte a estratégia do exemplo, sem usar suas dimensões anteriores.

Salve como `P03_variante.dxf`. Explique como encontrou a distância entre centros e como demonstrou a tangência. A translação de todo o perfil para outra posição não altera as relações exigidas.

## Aprofundamento — distância e ângulo na entrada polar

Uma entrada cartesiana `@30,40` desloca 30 unidades para a direita e 40 para cima. O segmento resultante mede 50 unidades, porque seu comprimento é a hipotenusa do triângulo de catetos 30 e 40. Não confunda uma componente do deslocamento com o comprimento do segmento.

Quando comprimento e direção são dados, pode-se usar a entrada polar. Ribeiro, Peres e Izidoro (2013, seção 12.5.2, p. 177) apresentam essa alternativa para usar diretamente distância e ângulo, sem calcular suas componentes cartesianas. No LibreCAD, `@50<30` indica um ponto a 50 unidades da referência relativa, em direção de 30 graus. Na configuração angular descrita pelo manual, zero grau aponta para a direita e ângulos positivos crescem no sentido anti-horário. O ângulo é medido em relação ao eixo X positivo, não automaticamente em relação ao segmento anterior.

Como ensaio separado, inicie uma linha em um ponto livre e informe `@50<30`. Confira comprimento e direção. Depois faça outro segmento de 50 unidades, a partir de um novo ponto, com `@50<0`. O segundo é horizontal; os dois têm o mesmo comprimento. Não acrescente esses segmentos ao contorno que será entregue.

Ao trabalhar com valores decimais, use a sintaxe aceita pela entrada de coordenadas; nos exemplos deste livro, o ponto é o separador decimal e a vírgula separa componentes. O valor exibido nas propriedades pode usar outra apresentação conforme a configuração regional.

## Entregue e revise

A entrega principal é `P03_perfil.dxf`, com o perfil conferido. Registre as medidas e relações no caderno ou na ficha opcional P03. O arquivo corrigido e a variante pertencem aos aprofundamentos e podem ser solicitados posteriormente pelo professor. Os ensaios de captura e de coordenadas polares não precisam ser entregues nem incorporados ao perfil. Ainda não é necessária uma prancha completa.

Antes de encerrar, responda:

1. Por que capturar um ponto sobre a circunferência não substitui a captura de seu centro?
2. Qual é a diferença entre um encontro coincidente e um encontro tangente?
3. Por que duas entidades que parecem se tocar podem não compartilhar o mesmo ponto?
4. Por que as linhas auxiliares AD e BC ajudam a construir os centros sem estimá-los visualmente?
5. Quais medidas permanecem iguais quando todo o perfil é apenas transladado?

O próximo capítulo tratará da edição e da organização. As referências que você aprendeu a selecionar continuarão necessárias para mover, copiar e revisar elementos com controle.

[Arquivos e demais apoios](arquivos.md)
