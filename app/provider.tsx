"use client"
import { UserDetailContext } from '@/context/UserDetailContext';
import { useUser } from '@clerk/nextjs';
import axios from 'axios';
import React, { useEffect, useState } from 'react';

function Provider({ children , }: Readonly<{children: React.ReactNode;}>) {

    const { isLoaded, isSignedIn } = useUser();
    const [userDetail, setUserDetail] = useState<unknown>(null);

    useEffect(() => {
        if (!isLoaded || !isSignedIn) return;

        let active = true;

        axios.post('/api/users')
            .then((result) => {
                if (active) setUserDetail(result.data);
            })
            .catch((error: unknown) => {
                // Keep the app usable when sign-in or the database is unavailable.
                if (axios.isAxiosError(error)) {
                    console.error('Could not load the signed-in user profile:', {
                        url: error.config?.url,
                        method: error.config?.method,
                        status: error.response?.status,
                        response: error.response?.data,
                        code: error.code,
                        message: error.message,
                    });
                } else {
                    console.error('Could not load the signed-in user profile:', error);
                }
            });

        return () => {
            active = false;
        };
    }, [isLoaded, isSignedIn]);

    return (
        <div>
            <UserDetailContext.Provider value={{ userDetail, setUserDetail }}>
                {children}
            </UserDetailContext.Provider>
        </div>
    )
}

export default Provider;
