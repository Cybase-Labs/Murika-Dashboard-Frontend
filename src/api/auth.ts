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