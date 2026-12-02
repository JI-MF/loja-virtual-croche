
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { gerarPdfPedido } from "../../lib/pdf-pedido-service.js";

describe("PDF Pedido Service", () => {
    const pedidoTeste = {
        id: 999,
        data_pedido: new Date("2026-12-02T10:00:00"),
        status: "CONFIRMADO",
        valor_total: 150,
        cliente: {
            nome: "Cliente Teste",
        },
        pagamento: [
            {
                status: "APROVADO",
            },
        ],
        item_pedido: [
            {
                quantidade: 2,
                preco_unitario: 50,
                produto: {
                    nome: "Bolsa de Crochê",
                },
            },
            {
                quantidade: 1,
                preco_unitario: 50,
                produto: {
                    nome: "Blusa de Crochê",
                },
            },
        ],
    };

    it("deve gerar um PDF válido e retornar um Buffer", async () => {
        const resultado = await gerarPdfPedido(pedidoTeste);

        expect(Buffer.isBuffer(resultado)).toBe(true);
        expect(resultado.length).toBeGreaterThan(0);

        const pdf = await PDFDocument.load(resultado);

        expect(pdf.getPageCount()).toBeGreaterThan(0);
    });

    it("deve rejeitar um pedido sem itens", async () => {
        const pedidoInvalido = {
            ...pedidoTeste,
            item_pedido: [],
        };

        await expect(
            gerarPdfPedido(pedidoInvalido)
        ).rejects.toThrow(
            "Dados insuficientes para gerar o PDF do pedido."
        );
    });
});
