const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "rakeshtripathy232@gmail.com",
    pass: "elqasmijvtgquqde",
  },
});

(async () => {
  try {
    await transporter.verify();
    console.log("SMTP VERIFIED");

    await transporter.sendMail({
      from: "rakeshtripathy232@gmail.com",
      to: "rakeshtripathy232@gmail.com",
      subject: "Test",
      text: "Hello",
    });

    console.log("MAIL SENT");
  } catch (e) {
    console.error(e);
  }
})();