import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("邮箱格式不正确"),
  name: z.string().trim().min(2, "昵称至少 2 个字符").max(20, "昵称最多 20 个字符"),
  password: z.string().min(6, "密码至少 6 位").max(64, "密码最多 64 位"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("邮箱格式不正确"),
  // 上限与 registerSchema 对齐，防止超大 body 造成 bcrypt 处理耗时（bcrypt 仅取前 72 字节）
  password: z.string().min(1, "请输入密码").max(64, "密码最多 64 位"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;