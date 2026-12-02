import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function formatarMoeda(valor) {
    const numero = Number(valor);

    if (!Number.isFinite(numero)) {
        throw new Error("Valor monetário inválido ao gerar PDF.");
    }

    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    })
        .format(numero)
        .replace(/\u00a0/g, " ");
}

function formatarStatus(status) {
    if (!status) {
        return "Não informado";
    }

    return String(status).replaceAll("_", " ");
}

export async function gerarPdfPedido(pedido) {
    if (
        !pedido ||
        !pedido.id ||
        !pedido.data_pedido ||
        !pedido.item_pedido ||
        pedido.item_pedido.length === 0
    ) {
        throw new Error("Dados insuficientes para gerar o PDF do pedido.");
    }

    const pdfDoc = await PDFDocument.create();

    const fonteNormal = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fonteNegrito = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const larguraPagina = 595.28;
    const alturaPagina = 841.89;
    const margem = 50;
    const larguraUtil = larguraPagina - margem * 2;

    let pagina;
    let y;

    function criarPagina() {
        pagina = pdfDoc.addPage([larguraPagina, alturaPagina]);
        y = alturaPagina - margem;

        pagina.drawText("PRODUÇÕES DA VICK CROCHÊ", {
            x: margem,
            y,
            size: 17,
            font: fonteNegrito,
            color: rgb(0.20, 0.20, 0.20),
        });

        y -= 28;

        pagina.drawText(`Comprovante do pedido #${pedido.id}`, {
            x: margem,
            y,
            size: 12,
            font: fonteNormal,
            color: rgb(0.35, 0.35, 0.35),
        });

        y -= 25;

        pagina.drawLine({
            start: { x: margem, y },
            end: { x: larguraPagina - margem, y },
            thickness: 1,
            color: rgb(0.80, 0.80, 0.80),
        });

        y -= 25;
    }

    function verificarEspaco(altura = 18) {
        if (y - altura < margem) {
            criarPagina();
        }
    }

    function escreverTexto(texto, opcoes = {}) {
        const {
            tamanho = 10,
            negrito = false,
            recuo = 0,
            cor = rgb(0.20, 0.20, 0.20),
        } = opcoes;

        const fonte = negrito ? fonteNegrito : fonteNormal;
        const textoFormatado = String(texto);

        const palavras = textoFormatado.split(/\s+/);
        let linha = "";

        for (const palavra of palavras) {
            const tentativa = linha ? `${linha} ${palavra}` : palavra;

            if (
                fonte.widthOfTextAtSize(tentativa, tamanho) >
                larguraUtil - recuo
            ) {
                if (linha) {
                    verificarEspaco(16);

                    pagina.drawText(linha, {
                        x: margem + recuo,
                        y,
                        size: tamanho,
                        font: fonte,
                        color: cor,
                    });

                    y -= 15;
                }

                linha = palavra;
            } else {
                linha = tentativa;
            }
        }

        if (linha) {
            verificarEspaco(16);

            pagina.drawText(linha, {
                x: margem + recuo,
                y,
                size: tamanho,
                font: fonte,
                color: cor,
            });

            y -= 15;
        }
    }

    criarPagina();

    escreverTexto("INFORMAÇÕES DO PEDIDO", {
        tamanho: 11,
        negrito: true,
    });

    escreverTexto(
        `Número: #${pedido.id}`
    );

    escreverTexto(
        `Data: ${new Date(pedido.data_pedido).toLocaleString("pt-BR")}`
    );

    escreverTexto(
        `Status do pedido: ${formatarStatus(pedido.status)}`
    );

    const pagamento = pedido.pagamento?.[0];

    escreverTexto(
        `Status do pagamento: ${formatarStatus(pagamento?.status)}`
    );

    if (pedido.cliente?.nome) {
        escreverTexto(`Cliente: ${pedido.cliente.nome}`);
    }

    y -= 15;

    escreverTexto("PRODUTOS", {
        tamanho: 11,
        negrito: true,
    });

    y -= 5;

    for (const item of pedido.item_pedido) {
        const nomeProduto = item.produto?.nome ?? "Produto não identificado";
        const quantidade = Number(item.quantidade);
        const precoUnitario = Number(item.preco_unitario);

        if (
            !Number.isFinite(quantidade) ||
            quantidade <= 0 ||
            !Number.isFinite(precoUnitario) ||
            precoUnitario < 0
        ) {
            throw new Error("Item do pedido contém valores inválidos.");
        }

        const subtotal = quantidade * precoUnitario;

        escreverTexto(nomeProduto, {
            tamanho: 10,
            negrito: true,
        });

        escreverTexto(
            `Quantidade: ${quantidade} | Valor unitário: ${formatarMoeda(precoUnitario)}`,
            { recuo: 10 }
        );

        escreverTexto(
            `Subtotal: ${formatarMoeda(subtotal)}`,
            { recuo: 10 }
        );

        y -= 8;
    }

    y -= 5;

    verificarEspaco(35);

    pagina.drawLine({
        start: { x: margem, y },
        end: { x: larguraPagina - margem, y },
        thickness: 1,
        color: rgb(0.80, 0.80, 0.80),
    });

    y -= 25;

    escreverTexto(
        `VALOR TOTAL: ${formatarMoeda(pedido.valor_total)}`,
        {
            tamanho: 13,
            negrito: true,
        }
    );

    verificarEspaco(30);

    y -= 15;

    escreverTexto("Agradecemos pela sua compra!", {
        tamanho: 10,
    });

    escreverTexto("Produções da Vick Crochê", {
        tamanho: 10,
        negrito: true,
    });

    const pdfBytes = await pdfDoc.save();

    return Buffer.from(pdfBytes);
}
