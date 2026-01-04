/**
 * 用户信息管理工具
 * 用于存储和获取当前登录用户的信息，包括角色
 * role: 1=管理员, 2=医生, 3=用户
 */

export interface UserInfo {
  id: string;
  username: string;
  name: string;
  role: number; // 1=管理员, 2=医生, 3=用户
  phone?: string;
  address?: string;
}

// 角色常量
export const ROLE_ADMIN = 1;
export const ROLE_DOCTOR = 2;
export const ROLE_USER = 3;

/**
 * 角色数字转字符串（用于兼容旧代码）
 */
export function roleToString(role: number): string {
  if (role === ROLE_ADMIN) return 'admin';
  if (role === ROLE_DOCTOR) return 'doctor';
  return 'user';
}

/**
 * 角色字符串转数字
 */
export function roleToNumber(role: string): number {
  if (role === 'admin') return ROLE_ADMIN;
  if (role === 'doctor') return ROLE_DOCTOR;
  return ROLE_USER;
}

const USER_INFO_KEY = 'phms_user_info';

/**
 * 保存用户信息到sessionStorage
 */
export function saveUserInfo(userInfo: UserInfo) {
  sessionStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo));
}

/**
 * 从sessionStorage获取用户信息
 */
export function getUserInfo(): UserInfo | null {
  const data = sessionStorage.getItem(USER_INFO_KEY);
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    // 确保role是数字类型
    if (parsed && parsed.role !== undefined) {
      let role = parsed.role;
      // 如果是字符串，转换为数字
      if (typeof role === 'string') {
        if (role === 'admin' || role === '1') {
          role = ROLE_ADMIN;
        } else if (role === 'doctor' || role === '2') {
          role = ROLE_DOCTOR;
        } else if (role === 'user' || role === '3') {
          role = ROLE_USER;
        } else {
          role = parseInt(role) || ROLE_USER;
        }
      }
      // 确保是数字类型
      role = Number(role);
      if (isNaN(role) || (role !== ROLE_ADMIN && role !== ROLE_DOCTOR && role !== ROLE_USER)) {
        console.warn('sessionStorage中的角色值无效:', parsed.role, '，使用默认值3（用户）');
        role = ROLE_USER;
      }
      parsed.role = role;
    }
    return parsed;
  } catch (e) {
    console.error('解析用户信息失败:', e);
    return null;
  }
}

/**
 * 清除用户信息
 */
export function clearUserInfo() {
  sessionStorage.removeItem(USER_INFO_KEY);
}

/**
 * 获取用户角色（数字）
 */
export function getUserRole(): number {
  const userInfo = getUserInfo();
  return userInfo?.role || ROLE_USER;
}

/**
 * 检查用户是否有指定角色（数字）
 */
export function hasRole(role: number): boolean {
  const userRole = getUserRole();
  return userRole === role;
}

/**
 * 检查用户是否是管理员
 */
export function isAdmin(): boolean {
  return hasRole(ROLE_ADMIN);
}

/**
 * 检查用户是否是医生
 */
export function isDoctor(): boolean {
  return hasRole(ROLE_DOCTOR);
}

/**
 * 检查用户是否是普通用户
 */
export function isUser(): boolean {
  return hasRole(ROLE_USER);
}

