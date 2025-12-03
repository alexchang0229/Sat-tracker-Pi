import { Button, TextField } from '@mui/material';
import { useState } from 'react';

type Props = {
    onSatelliteAdded: () => void;
}

const AddSatellite = ({ onSatelliteAdded }: Props) => {
    const [satelliteId, setSatelliteId] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');

    const handleAddSatellite = async () => {
        if (!satelliteId.trim()) {
            setError('Please enter a satellite ID');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const result = await window.ipcRenderer.invoke('add-satellite', satelliteId.trim());

            if (result.success) {
                setSatelliteId('');
                onSatelliteAdded();
            } else {
                setError(result.error || 'Failed to add satellite');
            }
        } catch (err) {
            setError('Error adding satellite');
            console.error('Error adding satellite:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mt-4">
            <h3 className="text-lg mb-2">Add Satellite</h3>
            <div className="flex gap-2 items-start">
                <TextField
                    label="Satellite ID (NORAD)"
                    variant="outlined"
                    size="small"
                    value={satelliteId}
                    onChange={(e) => setSatelliteId(e.target.value)}
                    disabled={loading}
                    error={!!error}
                    helperText={error}
                    sx={{
                        flex: 1,
                        '& .MuiOutlinedInput-root': {
                            color: 'white',
                            '& fieldset': {
                                borderColor: 'rgba(255, 255, 255, 0.23)',
                            },
                            '&:hover fieldset': {
                                borderColor: 'rgba(255, 255, 255, 0.4)',
                            },
                        },
                        '& .MuiInputLabel-root': {
                            color: 'rgba(255, 255, 255, 0.7)',
                        },
                        '& .MuiFormHelperText-root': {
                            color: '#f44336',
                        },
                    }}
                />
                <Button
                    variant="contained"
                    onClick={handleAddSatellite}
                    disabled={loading}
                    sx={{
                        backgroundColor: '#1976d2',
                        '&:hover': {
                            backgroundColor: '#1565c0',
                        },
                    }}
                >
                    {loading ? 'Adding...' : 'Add'}
                </Button>
            </div>
        </div>
    );
};

export default AddSatellite;
