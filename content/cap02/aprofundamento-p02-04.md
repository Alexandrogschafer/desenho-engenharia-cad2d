# Aprofundamento — Conferência da placa com quatro furos

**Retome depois do capítulo 4.** Este é o roteiro anterior da placa com quatro furos; não corresponde à placa central exigida no capítulo 2.


Apoio ao capítulo 2 do livro **Desenho de engenharia em CAD 2D**.

Referência de preparação: LibreCAD v2.2.1.5, interface em português, Windows, conforme informações do autor. **Roteiro em preparação para teste integral:** as instruções foram preservadas da redação desenvolvida, mas ainda não foram todas executadas nessa versão. A captura inicial é real; capturas das operações continuam pendentes.

[Índice dos apoios](../index.md) · [Arquivos e referências](arquivos.md) · [Ficha P02](ficha-p02.md)

## Confira medidas e posições

Use as ferramentas de informação e as propriedades das entidades para preencher a ficha de conferência. Para medir o contorno, selecione pontos extremos com referências precisas; clicar aproximadamente sobre uma borda não é uma verificação confiável.

| Conferência | Resultado esperado |
|---|---|
| Comprimento das bordas horizontais | 120 mm |
| Comprimento das bordas verticais | 80 mm |
| Raio de cada círculo | 5 mm |
| Distância horizontal entre centros de uma mesma fileira | 90 mm |
| Distância vertical entre centros de uma mesma coluna | 50 mm |
| Afastamentos de cada centro às duas bordas mais próximas | 15 mm na horizontal e 15 mm na vertical |

As distâncias entre centros podem ser obtidas por medição precisa ou pela diferença entre as coordenadas absolutas dos centros. As coordenadas isoladas dependem do ponto inicial escolhido; as diferenças entre elas não mudam quando a placa inteira é apenas transladada. Registre o método usado. Se uma medida não coincidir, localize a entidade responsável antes de alterar o desenho inteiro.

### Separe afastamento horizontal, vertical e distância oblíqua

Para conferir o furo inferior esquerdo sem depender da posição absoluta da placa:

1. Consulte as propriedades do círculo e anote seu centro C=(Xc,Yc) e seu raio. O raio esperado é 5 mm.
2. Consulte o ponto inicial de uma das bordas que se encontram no canto inferior esquerdo e identifique esse canto P=(Xp,Yp). Se a entidade estiver orientada no sentido contrário, o canto poderá ser seu ponto final: confira os dois extremos.
3. Calcule Xc−Xp e Yc−Yp. Os resultados esperados são 15 mm e 15 mm. Isso verifica dois afastamentos independentes; não exige deslocar a placa para a origem.
4. Para o furo superior direito, use o canto superior direito: Xc−Xp=−15 e Yc−Yp=−15. Os sinais indicam direção; os afastamentos são 15 mm.
5. Repita nos outros cantos e confira todos os raios. Não altere os campos das propriedades durante a leitura.

Uma medição direta entre o canto e o centro fornece a distância oblíqua: √(15²+15²) ≈ 21,213 mm. Esse valor não é um erro do desenho e não deve ser comparado a um único afastamento de 15 mm. Na ferramenta de informação, diferencie distância total de suas componentes horizontal e vertical. O acesso exato às propriedades e a apresentação dessas componentes serão confirmados no teste da versão adotada.

### Use verificações que possam revelar o erro

Uma placa pode ter largura e altura corretas e conter um furo deslocado. Medir apenas o contorno não confirma as posições internas. Da mesma forma, verificar um único raio não confirma que todos os círculos têm o mesmo tamanho.

Comece pelo contorno, depois confira os afastamentos de cada centro às bordas e cada raio. Compare também relações entre elementos: os furos inferiores devem ter a mesma coordenada Y, e os da coluna esquerda, a mesma coordenada X. As verificações se complementam. Uma aparência simétrica não substitui a medição, e posições corretas de três círculos não confirmam o quarto.

Se usar a distância entre dois pontos, assegure a seleção dos pontos correspondentes. Para um centro de círculo, use uma referência precisa de centro quando disponível; clicar em uma posição que parece central pode introduzir um erro de seleção. A ficha deve registrar como você chegou ao resultado, para que outra pessoa consiga repetir a conferência.

Uma diferença exige investigação. Ela pode estar na geometria, na entidade escolhida ou no método de medição. Registre a medida obtida e examine essas possibilidades. Não ajuste o valor escrito em uma anotação para esconder uma diferença do desenho.

Agora aproxime a visualização e meça novamente uma borda. Afaste a visualização e repita. A medida deve permanecer a mesma: o zoom altera a apresentação na tela, não a geometria armazenada.

Salve as alterações, feche o desenho e reabra o DXF a partir da pasta de entrega. Verifique se o contorno e os furos permanecem presentes e se a unidade foi mantida. Reabrir o arquivo é parte da atividade.

### Compare duas posições da mesma placa

Depois de concluir seu desenho, abra separadamente os arquivos de referência `P02_orientada_referencia.dxf` e `P02_orientada_deslocada_referencia.dxf`. O segundo contém a mesma placa em outra posição da área de desenho. Confira uma largura, um raio e os afastamentos de um centro às bordas. Consulte também as coordenadas absolutas desse centro.

As coordenadas absolutas serão diferentes, enquanto as medidas e as relações internas deverão coincidir. Se cada arquivo for enquadrado automaticamente, os dois poderão até parecer ocupar a mesma posição na janela. A posição na tela depende da visualização; as coordenadas pertencem ao desenho. Essa comparação é complementar e não acrescenta outro arquivo obrigatório à entrega.

## Como usar este apoio

Consulte o procedimento necessário, execute no seu arquivo de trabalho e volte aos critérios de conferência do capítulo. Não substitua a tentativa pelo arquivo de referência. Registre a versão do programa e o ponto em que precisou de ajuda.
