// src/context/RemindersContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Reminder = {
    id: string;
    time: string;
    label: string;
};

type RemindersContextType = {
    reminders: Reminder[];
    addReminder: (reminder: Reminder) => void;
    removeReminder: (id: string) => void;
    updateReminder: (id: string, updated: Partial<Reminder>) => void;
};

const RemindersContext = createContext<RemindersContextType | undefined>(undefined);

export const RemindersProvider = ({ children }: { children: React.ReactNode }) => {
    const [reminders, setReminders] = useState<Reminder[]>([]);

    useEffect(() => {
        const loadReminders = async () => {
            const json = await AsyncStorage.getItem('reminders');
            if (json) setReminders(JSON.parse(json));
        };
        loadReminders();
    }, []);

    useEffect(() => {
        AsyncStorage.setItem('reminders', JSON.stringify(reminders));
    }, [reminders]);

    const addReminder = (reminder: Reminder) => {
        setReminders((prev) => [...prev, reminder]);
    };

    const removeReminder = (id: string) => {
        setReminders((prev) => prev.filter((r) => r.id !== id));
    };

    const updateReminder = (id: string, updated: Partial<Reminder>) => {
        setReminders((prev) =>
            prev.map((r) => (r.id === id ? { ...r, ...updated } : r))
        );
    };

    return (
        <RemindersContext.Provider value={{ reminders, addReminder, removeReminder, updateReminder }}>
            {children}
        </RemindersContext.Provider>
    );
};

export const useReminders = () => {
    const context = useContext(RemindersContext);
    if (!context) throw new Error('useReminders must be used within RemindersProvider');
    return context;
};
