import { isAxiosError } from "axios";
import api from "./axiosInstance";
import type { AuthUser } from "./authUtils";
import { getRefreshToken } from "./authUtils";

export interface AuthResponse {
  token: string;
  refreshToken: string;
  userId: string;
  username: string;
  email: string;
  role: string;
}

export interface AuthResult<T = AuthResponse> {
  success: boolean;
  errorCode?: string;
  message?: string;
  data: T;
}

export interface UpdateProfileResult {
  success: boolean;
  errorCode?: string;
  message?: string;
  /** UserDto returned by the backend on success. */
  data?: AuthUser | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface UpdateProfilePayload {
  username?: string;
  email?: string;
  nickname?: string;
  phone?: string;
  address?: string;
  occupation?: string;
  location?: string;
}

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: unknown } | undefined;
    const message = typeof data?.message === "string" ? data.message.trim() : "";
    if (message) return message;

    if (error.response?.status === 401) return "Invalid email or password.";
    if (error.response?.status === 400) return "Please check your details and try again.";
    if (!error.response) return "Couldn't reach the server. Check your connection and try again.";
  }
  return fallback;
}

export const login = async (
  data: LoginPayload
): Promise<AuthResult> => {
  const response = await api.post<AuthResult>("/auth/login", data);
  return response.data;
};

export const register = async (
  data: RegisterPayload
): Promise<AuthResult> => {
  const response = await api.post<AuthResult>("/auth/register", data);
  return response.data;
};

export const getMe = async (): Promise<AuthUser> => {
  const response = await api.get<AuthUser>("/auth/me");
  return response.data;
};

export const revokeRefreshToken = async (): Promise<void> => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return;

  try {
    await api.post("/auth/revoke", { refreshToken });
  } catch {
    // ignore - we clear locally regardless
  }
};

export const changePassword = async (
  data: ChangePasswordPayload
): Promise<{ success: boolean; errorCode?: string; message?: string }> => {
  const response = await api.post("/auth/change-password", data);
  return response.data;
};

export const updateProfile = async (
  data: UpdateProfilePayload
): Promise<UpdateProfileResult> => {
  const response = await api.put<UpdateProfileResult>("/auth/update-profile", data);
  return response.data;
};
