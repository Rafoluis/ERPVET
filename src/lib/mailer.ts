import nodemailer from 'nodemailer';

// Esta configuración es fija. Es TU cuenta la que envía.
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER, // Tu correo (ej: veterinaria@gmail.com)
    pass: process.env.GMAIL_APP_PASSWORD, // Tu clave de aplicación
  },
});

export const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    const info = await transporter.sendMail({
      from: `"Veterinaria ERP" <${process.env.GMAIL_USER}>`,
      to, // Aquí entra dinámicamente el correo del cliente
      subject,
      html,
    });
    console.log("Email enviado: %s", info.messageId);
    return { success: true };
  } catch (error) {
    console.error("Error enviando email:", error);
    return { success: false, error };
  }
};