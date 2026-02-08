import { apiClient } from "./client";
import { LoginResBodyDTO } from "./types/auth";
import { ResBodyDTO } from "./types/response";

export async function login(username: string, password: string): Promise<ResBodyDTO<LoginResBodyDTO>> {
    return apiClient.post('/v1/auth/login', { username, password })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function usernameLogin(username: string): Promise<ResBodyDTO<{ sessionId: string }>> {
    return apiClient.post('/v1/auth/login-by-username', { username })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function verifyLoginOTP(otp: string, sessionId?: string): Promise<ResBodyDTO<LoginResBodyDTO>> {
    return apiClient.post('/v1/auth/verify-login-otp', { otp, sessionId })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function resetPassword(username: string): Promise<ResBodyDTO<string>> {
    return apiClient.post('/v1/auth/reset-password', { username })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function confirmResetPassword(otp: string, newPassword: string, sessionId?: string): Promise<ResBodyDTO<string>> {
    return apiClient.post('/v1/auth/confirm-reset-password', { otp, newPassword, sessionId })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function googleLogin(token: string): Promise<ResBodyDTO<LoginResBodyDTO>> {
    return apiClient.post('/v1/auth/google-login', { token })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
