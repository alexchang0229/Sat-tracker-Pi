import React, { useEffect, useState } from 'react'

type Props = {
    globeContainerRef: React.RefObject<HTMLDivElement | null>;
}

// Tracks the size of the globe's container (not the window), so the globe
// fills whatever space the layout gives it next to the side panel.
const useResizeMap = ({
    globeContainerRef
}: Props) => {
    const [width, setWidth] = useState<number | undefined>(undefined);
    const [height, setHeight] = useState<number | undefined>(undefined);
    useEffect(() => {
        const el = globeContainerRef.current;
        if (!el) return;

        const update = () => {
            setWidth(el.clientWidth);
            setHeight(el.clientHeight);
        };
        update();

        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return { width, height };
}

export default useResizeMap
