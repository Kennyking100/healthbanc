import React, { createContext, useContext, useState } from 'react';
import axios from 'axios';
import Constants from 'expo-constants';

const LOGTAIL_TOKEN = 'mjoWUUFaVQRkvocRaq7kodfu';
const LOGTAIL_URL = 'https://s1313159.eu-nbg-2.betterstackdata.com/';

type LogLevel = 'info' | 'warn' | 'error';

type LoggerContextType = {
    log: (message: string, level?: LogLevel, context?: Record<string, any>) => void;
    setMetadata: (meta: Record<string, any>) => void;
};

const LoggerContext = createContext<LoggerContextType>({
    log: () => { },
    setMetadata: () => { },
});

export const useLogger = () => useContext(LoggerContext);

export const LogtailProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [metadata, setMetadataState] = useState<Record<string, any>>({
        appVersion: Constants.manifest?.version,
        platform: Constants.platform?.os,
    });

    const setMetadata = (meta: Record<string, any>) => {
        setMetadataState((prev) => ({ ...prev, ...meta }));
    };

    const log = async (
        message: string,
        level: LogLevel = 'info',
        context: Record<string, any> = {}
    ) => {
        try {
            await axios.post(
                LOGTAIL_URL,
                {
                    message,
                    level,
                    ...metadata,
                    ...context,
                },
                {
                    headers: {
                        Authorization: `Bearer ${LOGTAIL_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
        } catch (error) {
            console.error('[Logtail] Failed to log:', error);
        }
    };

    return (
        <LoggerContext.Provider value={{ log, setMetadata }}>
            {children}
        </LoggerContext.Provider>
    );
};
