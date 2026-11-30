export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export class Logger {
  private static format(level: LogLevel, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaString = meta ? ` | Meta: ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaString}`;
  }

  public static info(message: string, meta?: any): void {
    console.log(this.format('info', message, meta));
  }

  public static warn(message: string, meta?: any): void {
    console.warn(this.format('warn', message, meta));
  }

  public static error(message: string, meta?: any): void {
    console.error(this.format('error', message, meta));
  }

  public static debug(message: string, meta?: any): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(this.format('debug', message, meta));
    }
  }
}
