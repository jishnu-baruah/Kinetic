import React, { createContext, useContext, ReactNode } from 'react';
import { useBLE } from '../hooks/useBLE';

// Create the BLE context
const BLEContext = createContext<ReturnType<typeof useBLE> | null>(null);

// BLE Provider component
export function BLEProvider({ children }: { children: ReactNode }) {
    const bleHook = useBLE();

    return (
        <BLEContext.Provider value={bleHook}>
            {children}
        </BLEContext.Provider>
    );
}

// Custom hook to use BLE context
export function useBLEContext() {
    const context = useContext(BLEContext);
    if (!context) {
        throw new Error('useBLEContext must be used within a BLEProvider');
    }
    return context;
}