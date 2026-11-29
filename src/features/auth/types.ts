export interface User {
  id: string
  username: string
  email: string
  nickname: string
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
  /** 尚未登录或旧接口未返回时为空。 */
  lastLoginAt?: string | null
}

/** 后端登录 / 注册成功时返回的统一鉴权数据。 */
export interface AuthPayload {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: User
}

export interface LoginPayload {
  account: string
  password: string
}

export interface LoginCredentials extends LoginPayload {
  /** true 持久化到 localStorage，false 仅保留在当前标签页。 */
  remember: boolean
}

export interface RegisterPayload {
  username: string
  email: string
  password: string
  nickname?: string
}

export interface RegisterCredentials extends RegisterPayload {
  remember: boolean
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

/** 当前用户允许修改的资料字段；用户名、ID 和注册时间由服务端保持只读。 */
export interface UpdateProfilePayload {
  nickname?: string
  email?: string
}
