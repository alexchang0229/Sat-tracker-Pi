import { useState } from 'react';

type RefetchTLEsResult = {
    loading: boolean;
    error: string;
    successMessage: string;
    handleRefetchTLEs: () => Promise<void>;
};

export const useRefetchTLEs = (onSuccess: () => void): RefetchTLEsResult => {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [successMessage, setSuccessMessage] = useState<string>('');

    const handleRefetchTLEs = async () => {
        setLoading(true);
        setError('');
        setSuccessMessage('');

        try {
            const result = await window.ipcRenderer.invoke('update-all-tles');

            if (result.success) {
                setSuccessMessage(`Updated ${result.updated} satellite(s)`);
                onSuccess();
            } else if (result.failed > 0) {
                setError(`Failed to update ${result.failed} satellite(s)`);
            } else {
                setError('No satellites to update');
            }
        } catch (err) {
            setError('Error updating TLEs');
            console.error('Error updating TLEs:', err);
        } finally {
            setLoading(false);
            // Clear messages after 3 seconds
            setTimeout(() => {
                setSuccessMessage('');
                setError('');
            }, 3000);
        }
    };

    return {
        loading,
        error,
        successMessage,
        handleRefetchTLEs,
    };
};
