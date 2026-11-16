import { PrismaClient } from '@prisma/client';
import { runOfficialSeed } from './seed/index';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Iniciando seed oficial UNIFIO (Engenharia de Software - Grade Completa)...');
  const summary = await runOfficialSeed(prisma);
  console.log('✅ Seed Oficial UNIFIO (9 páginas do PDF de Engenharia de Software) concluído!');
  console.log(`   - Salas criadas: ${summary.environmentCodes.join(', ')}`);
}

main()
  .catch((error) => {
    console.error('❌ Erro ao executar seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
