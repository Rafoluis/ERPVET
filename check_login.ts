import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("\n🔍 --- DIAGNÓSTICO DE VERDAD ---");
  const dniBuscado = '12345678';
  
  // 1. Buscamos al usuario tal cual lo ve el sistema
  const user = await prisma.usuario.findFirst({
    where: { dni: dniBuscado },
    include: { roles: { include: { rol: true } } }
  });

  if (!user) {
    console.error("❌ EL USUARIO NO EXISTE EN LA BD.");
    return;
  }

  console.log(`✅ Usuario encontrado: ${user.nombre} ${user.apellido}`);
  console.log(`🔑 Contraseña en BD:   '${user.password}'`);
  
  // 2. Simulamos lo que hace tu login
  const passIngresada = '12345';
  console.log(`⌨️  Contraseña probada: '${passIngresada}'`);

  if (user.password === passIngresada) {
      console.log("✅ RESULTADO: COINCIDEN (Texto Plano).");
      console.log("   Si el login falla, es porque el archivo 'src/lib/auth.ts' DENTRO de Docker es viejo.");
  } else {
      console.error("❌ RESULTADO: NO COINCIDEN.");
      if (user.password.startsWith('$2')) {
          console.log("⚠️  La BD tiene una contraseña ENCRIPTADA, pero tú estás probando texto plano.");
      }
  }

  // 3. Verificamos roles
  if (user.roles.length > 0) {
      console.log(`👤 Rol detectado: ${user.roles[0].rol.nombre}`);
  } else {
      console.error("❌ ERROR FATAL: El usuario no tiene rol (esto causa error en auth.ts).");
  }
  console.log("------------------------------\n");
}

main().finally(async () => await prisma.$disconnect());