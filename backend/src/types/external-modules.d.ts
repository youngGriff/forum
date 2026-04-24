declare module 'nodemailer' {
  const nodemailer: {
    createTransport: (options: unknown) => { sendMail: (input: unknown) => Promise<void> };
  };

  export default nodemailer;
}
