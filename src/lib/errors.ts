// 后台管理的业务错误：由 action 捕获后转成中文提示，避免裸抛 500
export class AdminError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminError";
  }
}