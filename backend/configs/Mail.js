import nodemailer from "nodemailer"
import dotenv from "dotenv"
import path from "path"
dotenv.config({ path: path.join(process.cwd(), ".env") })
console.log("Email Config Debug:");
console.log("process.env.EMAIL:", process.env.EMAIL ? "Defined" : "Undefined");
console.log("process.env.EMAIL_PASS:", process.env.EMAIL_PASS ? "Defined" : "Undefined");

const transporter = nodemailer.createTransport({
  service: "Gmail",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASS,
  },
});


const sendMail = async (to, otp) => {
  await transporter.sendMail({
    from: process.env.EMAIL,
    to: to,
    subject: "Reset Your Password",
    html: `<p>Your OTP for Password Reset is <b>${otp}</b>.
        It expires in 5 minutes.</p>`
  })
}


export default sendMail