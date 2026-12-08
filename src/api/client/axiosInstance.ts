
import { create } from "axios";

export const apiClient = create({
    baseURL: process.env.EXPO_PUBLIC_API_URL,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});
