import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    // Axios instance with base URL and automatic token handling
    const api = axios.create({
        baseURL: 'http://localhost:5001/api',
    });

    // Automatically add Authorization header to every request
    api.interceptors.request.use((config) => {
        const currentToken = localStorage.getItem('token');
        if (currentToken) {
            config.headers.Authorization = `Bearer ${currentToken}`;   // Must have "Bearer " with space
        }
        return config;
    });

    // Load user when token exists (on app start or refresh)
    useEffect(() => {
        const loadUser = async () => {
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const res = await api.get('/auth/me');
                setUser(res.data.data.user);
            } catch (err) {
                console.error("Failed to load user:", err.response?.data || err.message);
                localStorage.removeItem('token');
                setToken(null);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        loadUser();
    }, [token]);

    // Login Function
    const login = async (email, password) => {
        try {
            const res = await api.post('/auth/login', { email, password });

            const newToken = res.data.data.token;
            localStorage.setItem('token', newToken);
            setToken(newToken);
            setUser(res.data.data.user);

            return res.data;
        } catch (err) {
            console.error("Login error:", err.response?.data || err.message);
            throw err.response?.data || { message: 'Login failed' };
        }
    };

    // Register Function
    const register = async (username, email, password) => {
        try {
            const res = await api.post('/auth/register', { username, email, password });

            const newToken = res.data.data.token;
            localStorage.setItem('token', newToken);
            setToken(newToken);
            setUser(res.data.data.user);

            return res.data;
        } catch (err) {
            console.error("Register error:", err.response?.data || err.message);
            throw err.response?.data || { message: 'Registration failed' };
        }
    };

    // Logout Function
    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            loading,
            login,
            register,
            logout,
            api
        }}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom Hook to use Auth Context
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;