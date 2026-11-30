require("dotenv").config();
const nodemailer = require("nodemailer");

const transporte = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  secure: process.env.MAIL_SECURE === "true",
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
});

async function enviarCodigo(destino, codigo) {
  await transporte.sendMail({
    from: process.env.MAIL_FROM,
    to: destino,
    subject: "Código de verificación ManSys",
    text: `Tu código de verificación es ${codigo}. Vence en 5 minutos y solo sirve una vez. Si no lo solicitaste, ignora este mensaje.`,
    html: `<p>Tu código de verificación de ManSys es:</p>
           <h2 style="letter-spacing:4px">${codigo}</h2>
           <p>Vence en 5 minutos y solo sirve una vez.<br>Si no lo solicitaste, ignora este mensaje.</p>`,
  });
}

module.exports = { enviarCodigo };
