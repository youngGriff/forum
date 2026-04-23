declare module 'nodemailer' {
  const nodemailer: {
    createTransport: (options: unknown) => { sendMail: (input: unknown) => Promise<void> };
  };

  export default nodemailer;
}

declare module 'ws' {
  export class WebSocket {
    static readonly OPEN: number;
    readyState: number;
    send(data: string): void;
    close(code?: number, reason?: string): void;
    terminate(): void;
    ping(): void;
    on(event: 'pong' | 'close' | 'error', listener: () => void): void;
  }
}
