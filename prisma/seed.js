"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    await prisma.classificacao.deleteMany();
    await prisma.observacao.deleteMany();
    await prisma.ideia.deleteMany();
    const ideia1 = await prisma.ideia.create({
        data: {
            reAutor: '12345',
            oQuePodeSerMelhorado: 'Tempo de resposta do suporte interno',
            comoEFeitoHoje: 'Chamados sao abertos por email sem SLA definido',
            comoPodeSerMelhorado: 'Implantar ferramenta de ticket com SLA',
            qualBeneficio: 'Reducao do tempo medio de atendimento',
            dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
        },
    });
    const ideia2 = await prisma.ideia.create({
        data: {
            reAutor: '54321',
            oQuePodeSerMelhorado: 'Consolidacao de relatorios operacionais',
            comoEFeitoHoje: 'Planilhas sao consolidadas manualmente',
            comoPodeSerMelhorado: 'Automatizar exportacao e consolidacao',
            qualBeneficio: 'Reducao de retrabalho e erros manuais',
            dataRegistro: new Date('2026-06-11T00:00:00.000Z'),
        },
    });
    const ideia3 = await prisma.ideia.create({
        data: {
            reAutor: '77777',
            oQuePodeSerMelhorado: 'Controle de insumos',
            comoEFeitoHoje: 'Controle em ficha impressa',
            comoPodeSerMelhorado: 'Registrar movimentacao em sistema',
            qualBeneficio: 'Maior rastreabilidade',
            dataRegistro: new Date('2026-06-12T00:00:00.000Z'),
        },
    });
    await prisma.observacao.createMany({
        data: [
            {
                ideiaId: ideia1.id,
                dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
                observacao: 'Ideia viavel tecnicamente, aguardando avaliacao financeira.',
                reResponsavelAvaliacao: '999',
            },
            {
                ideiaId: ideia2.id,
                dataObservacao: new Date('2026-06-13T00:00:00.000Z'),
                observacao: 'Necessario validar integracao com ERP atual.',
                reResponsavelAvaliacao: '888',
            },
        ],
    });
    await prisma.classificacao.create({
        data: {
            ideiaId: ideia3.id,
            dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
            resultado: client_1.ResultadoClassificacao.CANCELADA,
            parecer: 'Nao aprovada por inviabilidade operacional neste momento.',
            reResponsavelClassificacao: '999',
        },
    });
}
main()
    .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map