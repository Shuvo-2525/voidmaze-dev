'use client';

import { useState, useEffect } from 'react';
import { signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export function useAuth() {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!auth) {
            console.warn("Auth not initialized (missing keys)");
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, (u) => {
            if (u) {
                setUser(u);
                setLoading(false);
            } else {
                // Auto sign-in
                signInAnonymously(auth).catch((error) => {
                    console.error("Auth Error:", error);
                    setLoading(false);
                });
            }
        });

        return () => unsubscribe();
    }, []);

    return { user, loading };
}
