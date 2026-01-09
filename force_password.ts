import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("🔧 ARREGLANDO CONTRASEÑA...");
  
  // Forzamos la actualización directa
  const resultado = await prisma.usuario.updateMany({
    where: { dni: '12345678' }, // El usuario Admin que encontramos
    data: { password: '12345' } // <--- LA PONEMOS PLANA
  });

  if (resultado.count > 0) {
    console.log("✅ ¡ÉXITO! Contraseña cambiada a '12345' (sin encriptar).");
    console.log("👉 Ahora intenta loguearte.");
  } else {
    console.error("❌ No se encontró el usuario para actualizar.");
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());