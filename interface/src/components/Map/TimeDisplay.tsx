import React from 'react';
import { useCurrentTime } from '../../hooks/useCurrentTime';

const TimeDisplay: React.FC = () => {
    const currentTime = useCurrentTime();
    const timeString = currentTime.toFormat('yyyy-MM-dd HH:mm:ss') + ' UTC';

    return (
        <div
            style={{
                position: 'absolute',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '8px',
                fontSize: '18px',
                fontFamily: 'monospace',
                fontWeight: 'bold',
                zIndex: 10,
                backdropFilter: 'blur(5px)',
            }}
        >
            {timeString}
        </div>
    );
};

export default TimeDisplay;
