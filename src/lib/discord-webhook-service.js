export async function enviarAlertaDiscordPedido({
    pedidoId,
    status,
}) {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

    if (!webhookUrl) {
        console.warn(
            "Discord: variável DISCORD_WEBHOOK_URL não configurada."
        );
        return false;
    }

    const mensagem = {
        embeds: [
            {
                title: "Novo pedido confirmado!",
                description:
                    "Um pagamento foi aprovado e o pedido foi confirmado.",
                color: 5763719,
                fields: [
                    {
                        name: "Pedido",
                        value: String(pedidoId),
                        inline: true,
                    },
                    {
                        name: "Status",
                        value: String(status),
                        inline: true,
                    },
                ],
                timestamp: new Date().toISOString(),
            },
        ],
    };

    const resposta = await fetch(webhookUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(mensagem),
    });

    if (!resposta.ok) {
        throw new Error(
            `Falha ao enviar alerta ao Discord. HTTP ${resposta.status}.`
        );
    }

    console.info("Alerta de pedido enviado ao Discord.", {
        pedidoId,
    });

    return true;
}
