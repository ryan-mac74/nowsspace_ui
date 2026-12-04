"use client";

import { useState } from "react";
import type { TranslationKey } from "../i18n/translations";

export type Message = {
    id: string;
    role: "user" | "ai";
    content: string;
    errorKey?: TranslationKey;
};

export function useChat(sdkUrl: string) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Show the error in the chat as an AI message
    const addErrorMessage = (errorKey: TranslationKey) => {
        setMessages((prev) => [
            ...prev,
            { id: crypto.randomUUID(), role: "ai", content: "", errorKey },
        ]);
    };

    const sendMessage = async (text: string) => {
        // Don't send empty messages
        if (!text.trim()) {
            return;
        }

        // Add user message to UI immediately
        const userMsg: Message = {
            id: crypto.randomUUID(),
            role: "user",
            content: text,
        };
        setMessages((prev) => [...prev, userMsg]);
        setIsLoading(true);

        try {
            const res = await fetch(`${sdkUrl}/ai/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: text,
                }),
            });

            if (res.ok) {
                const data = await res.json();

                // Add AI response to the frontend
                const aiMsg: Message = {
                    id: crypto.randomUUID(),
                    role: "ai",
                    content: data.response,
                };
                setMessages((prev) => [...prev, aiMsg]);
            } else {
                // Read actual error message from the backend
                const errorData = await res.json().catch(() => null);
                console.warn(errorData?.detail || res.statusText);

                // 503 / 504 / 429 = temporary overload, anything else = generic failure
                const isBusy = [429, 503, 504].includes(res.status);
                addErrorMessage(isBusy ? "chat.error.busy" : "chat.error.generic");
            }
        } catch (error) {
            console.warn("❌ API Error:", error);
            addErrorMessage("chat.error.generic");
        } finally {
            setIsLoading(false);
        }
    };

    return { messages, isLoading, sendMessage };
}
