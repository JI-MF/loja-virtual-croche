
import {
    describe,
    it,
    expect,
    vi,
    beforeAll,
    beforeEach,
    afterAll,
} from "vitest";

const { enviarEmailMock, gerarPdfMock } = vi.hoisted(() => ({
    enviarEmailMock: vi.fn(),
    gerarPdfMock: vi.fn(),
}));

vi.mock("nodemailer", () => ({
    default: {
        createTransport: vi.fn(() => ({
            sendMail: enviarEmailMock,
        })),
    },
}));

vi.mock("../../lib/pdf-pedido-service.js", () => ({
    gerarPdfPedido: gerarPdfMock,
}));

let enviarOTP;
let enviarConfirmacaoPedido;

const pdfTeste = Buffer.from("%PDF-1.4 teste");
const resultadoEnvio = { messageId: "teste-123" };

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
    ],
};

describe("Email Service", () => {
    beforeAll(async () => {
        vi.stubEnv("EMAIL_USER", "teste@exemplo.com");
        vi.stubEnv("EMAIL_APP_PASSWORD", "senha-teste");

        const emailService = await import("../../lib/email-service.js");

        enviarOTP = emailService.enviarOTP;
        enviarConfirmacaoPedido =
            emailService.enviarConfirmacaoPedido;
    });

    beforeEach(() => {
        vi.clearAllMocks();

        enviarEmailMock.mockResolvedValue(resultadoEnvio);
        gerarPdfMock.mockResolvedValue(pdfTeste);
    });

    afterAll(() => {
        vi.unstubAllEnvs();
    });

    it("deve enviar o código OTP sem anexos", async () => {
        const resultado = await enviarOTP(
            "cliente@exemplo.com",
            "123456"
        );

        expect(resultado).toEqual(resultadoEnvio);

        expect(enviarEmailMock).toHaveBeenCalledTimes(1);

        const mensagem = enviarEmailMock.mock.calls[0][0];

        expect(mensagem.to).toBe("cliente@exemplo.com");
        expect(mensagem.subject).toBe(
            "Código de verificação - Produções da Vick"
        );

        expect(mensagem.text).toContain("123456");
        expect(mensagem.html).toContain("123456");

        expect(mensagem.attachments).toBeUndefined();

        expect(gerarPdfMock).not.toHaveBeenCalled();
    });

    it("deve gerar o PDF e anexá-lo ao e-mail de confirmação", async () => {
        const resultado = await enviarConfirmacaoPedido(
            "cliente@exemplo.com",
            pedidoTeste
        );

        expect(resultado).toEqual(resultadoEnvio);

        expect(gerarPdfMock).toHaveBeenCalledTimes(1);
        expect(gerarPdfMock).toHaveBeenCalledWith(pedidoTeste);

        expect(enviarEmailMock).toHaveBeenCalledTimes(1);

        const mensagem = enviarEmailMock.mock.calls[0][0];

        expect(mensagem.to).toBe("cliente@exemplo.com");

        expect(mensagem.subject).toBe(
            "Confirmação do pedido #999 - Produções da Vick"
        );

        expect(mensagem.text).toContain("Cliente Teste");
        expect(mensagem.text).toContain("Bolsa de Crochê");

        expect(mensagem.attachments).toHaveLength(1);

        expect(mensagem.attachments[0]).toEqual({
            filename: "pedido-999.pdf",
            content: pdfTeste,
            contentType: "application/pdf",
        });
    });
});
