import React, { useEffect, useState } from 'react'

type Props = {
    globeContainerRef: React.RefObject<HTMLDivElement | null>;
}

const useResizeMap = ({
    globeContainerRef
}: Props) => {
    const [width, setWidth] = useState(globeContainerRef.current?.offsetWidth);
    const [height, setHeight] = useState(globeContainerRef.current?.offsetHeight);
    useEffect(() => {

        function handleResize() {
            if (globeContainerRef.current) {
                setWidth(globeContainerRef.current.offsetWidth);
                setHeight(globeContainerRef.current.offsetHeight);
            }
        }
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);
    return { width, height };
}

export default useResizeMap