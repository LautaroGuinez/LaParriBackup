
'use client';

import type { User, UserRole } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken, removeAuthToken, setAuthToken, decodeToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const USERS_ENDPOINT = `${API_URL}/users`;
const LOGIN_ENDPOINT = `${USERS_ENDPOINT}/login`;

const roleMap: Record<number, UserRole> = {
    1: 'Administrador',
    2: 'Cajero',
    3: 'Cocinero',
};

export const getIdFromRole = (role: UserRole): number => {
    const map: Record<UserRole, number> = {
        'Administrador': 1,
        'Cajero': 2,
        'Cocinero': 3,
    };
    return map[role] || 2;
};

export const getRoleFromId = (id: number): UserRole => roleMap[id] || 'Cajero';

const getHeaders = () => {
    const token = getAuthToken();
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};


export const getUsers = async (): Promise<{ success: boolean; data?: User[]; message?: string }> => {
    try {
        const response = await fetch(USERS_ENDPOINT, { 
            cache: 'no-store', 
            headers: getHeaders()
        });
        const responseText = await response.text();
        
        if (!response.ok) {
            const errorData = JSON.parse(responseText || '{ "message": "Failed to fetch users" }');
            throw new Error(errorData.message);
        }
        const responseData = JSON.parse(responseText);
        const usersFromApi = responseData.users || [];

        const normalizedUsers: User[] = usersFromApi.map((user: any) => ({
            ...user,
            id: String(user.id),
            dni: String(user.dni), // Ensure DNI is a string
            role: getRoleFromId(user.roleId),
        }));

        return { success: true, data: normalizedUsers };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
};

export const getUserById = async (id: string): Promise<User | undefined> => {
    try {
        const response = await fetch(`${USERS_ENDPOINT}/${id}`, { 
            cache: 'no-store',
            headers: getHeaders()
        });
        const responseText = await response.text();

        if (!response.ok) {
            if(response.status === 404) return undefined;
            throw new Error(`Failed to fetch user: ${responseText}`);
        }
        const responseData = JSON.parse(responseText);
        const userFromApi = responseData.user;

        if (!userFromApi) return undefined;

        return {
            ...userFromApi,
            id: String(userFromApi.id),
            dni: String(userFromApi.dni), // Ensure DNI is a string
            role: getRoleFromId(userFromApi.roleId),
        };

    } catch (error) {
        return undefined;
    }
};

export const addUser = async (userData: Omit<User, 'id'>): Promise<User | null> => {
    try {
        const payload = { ...userData, roleId: getIdFromRole(userData.role) };
        // @ts-ignore
        delete payload.role;

        const response = await fetch(`${USERS_ENDPOINT}/register`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        const responseText = await response.text();

        if (!response.ok) {
             const errorData = JSON.parse(responseText || '{ "message": "Failed to create user" }');
             console.error("[addUser] Error de la API:", errorData);
             throw new Error(errorData.message);
        }
        const responseData = JSON.parse(responseText);
        const newUser = responseData.user;
        
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'CREATE_USER',
            entityType: 'Usuario',
            entityId: String(newUser.id),
            description: `Usuario creado: ${newUser.firstName} ${newUser.lastName} (${newUser.username}).`,
        });
        return {
            ...newUser,
            id: String(newUser.id),
            dni: String(newUser.dni),
            role: getRoleFromId(newUser.roleId)
        };
    } catch (error) {
        console.error("[addUser] Error en la función addUser:", error);
        return null;
    }
};

export const updateUser = async (updatedUser: Partial<User> & { id: string }): Promise<User | undefined> => {
    try {
        const payload: any = { ...updatedUser };
        if(payload.role) {
            payload.roleId = getIdFromRole(payload.role);
            delete payload.role;
        }
        delete payload.id;
        
        const response = await fetch(`${USERS_ENDPOINT}/${updatedUser.id}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        const responseText = await response.text();
        
        if (!response.ok) {
            const errorData = JSON.parse(responseText || '{ "message": "Failed to update user" }');
            throw new Error(errorData.message);
        }
        const responseData = JSON.parse(responseText);
        const result = responseData.user;
        
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'UPDATE_USER',
            entityType: 'Usuario',
            entityId: result.id,
            description: `Usuario actualizado: ${result.firstName} ${result.lastName}.`,
        });
        return {
            ...result,
            id: String(result.id),
            dni: String(result.dni),
            role: getRoleFromId(result.roleId)
        };
    } catch (error) {
        return undefined;
    }
};

export const deleteUser = async (id: string): Promise<boolean> => {
    try {
        const userToDelete = await getUserById(id);
        const response = await fetch(`${USERS_ENDPOINT}/${id}`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        if (!response.ok) {
            const responseText = await response.text();
            throw new Error(`Failed to delete user: ${responseText}`);
        }
        
        if (userToDelete) {
             addActivityLog({
                actorRole: 'Administrador',
                actionType: 'DELETE_USER',
                entityType: 'Usuario',
                entityId: id,
                description: `Se eliminó el usuario: ${userToDelete.firstName} ${userToDelete.lastName}.`,
            });
        }
        return true;
    } catch (error) {
        return false;
    }
};

export const loginUser = async (email: string, password: string): Promise<{success: boolean; user?: User; token?: string; message?: string}> => {
    const payload = { email, password };
    try {
        const response = await fetch(LOGIN_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        
        const responseData = await response.json();

        if (!response.ok) {
             const errorMessage = responseData.error || "Credenciales incorrectas";
             addActivityLog({
                actorRole: 'Sistema',
                actionType: 'LOGIN_FAILURE',
                entityType: 'Sistema',
                description: `Intento de inicio de sesión fallido para el email: ${email}.`
            });
             return { success: false, message: errorMessage };
        }
        
        const userPayload = responseData.user;
        if (!userPayload || !userPayload.username) {
            throw new Error("Login response did not contain user payload.");
        }

        const fullUser: User = {
            id: String(userPayload.userid),
            firstName: userPayload.name,
            lastName: userPayload.lastName,
            username: userPayload.username,
            role: getRoleFromId(userPayload.roleId),
            dni: userPayload.dni || '',
            email: userPayload.email || email,
        };
        
        setAuthToken(responseData.token);

        addActivityLog({
            actorRole: fullUser.role,
            actorName: `${fullUser.firstName} ${fullUser.lastName}`,
            actionType: 'LOGIN_SUCCESS',
            entityType: 'Sistema',
            description: `Inicio de sesión exitoso para el usuario ${fullUser.username}.`
        });
        
        return { success: true, user: fullUser, token: responseData.token };

    } catch (error: any) {
        return { success: false, message: error.message || "Ocurrió un error inesperado." };
    }
};
