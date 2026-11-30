import React, { useRef, useEffect, useState, useCallback } from "react";
import Globe, { GlobeMethods } from "react-globe.gl";
import useResizeMap from "./useResizeMap";
import useMapSatellites from "./useMapSatellites";
import TimeDisplay from "./TimeDisplay";
import { useCurrentTime } from "../../hooks/useCurrentTime";
import { TextureLoader, ShaderMaterial, Vector2 } from "three";

// Custom shader: Blends night and day images to simulate day/night cycle
const dayNightShader = {
    vertexShader: `
      varying vec3 vNormal;
      varying vec2 vUv;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      #define PI 3.141592653589793
      uniform sampler2D dayTexture;
      uniform sampler2D nightTexture;
      uniform vec2 sunPosition;
      uniform vec2 globeRotation;
      varying vec3 vNormal;
      varying vec2 vUv;

      float toRad(in float a) {
        return a * PI / 180.0;
      }

      vec3 Polar2Cartesian(in vec2 c) { // [lng, lat]
        float theta = toRad(90.0 - c.x);
        float phi = toRad(90.0 - c.y);
        return vec3( // x,y,z
          sin(phi) * cos(theta),
          cos(phi),
          sin(phi) * sin(theta)
        );
      }

      void main() {
        float invLon = toRad(globeRotation.x);
        float invLat = -toRad(globeRotation.y);
        mat3 rotX = mat3(
          1, 0, 0,
          0, cos(invLat), -sin(invLat),
          0, sin(invLat), cos(invLat)
        );
        mat3 rotY = mat3(
          cos(invLon), 0, sin(invLon),
          0, 1, 0,
          -sin(invLon), 0, cos(invLon)
        );
        vec3 rotatedSunDirection = rotX * rotY * Polar2Cartesian(sunPosition);
        float intensity = dot(normalize(vNormal), normalize(rotatedSunDirection));
        vec4 dayColor = texture2D(dayTexture, vUv);
        vec4 nightColor = texture2D(nightTexture, vUv);
        float blendFactor = smoothstep(-0.1, 0.1, intensity);
        gl_FragColor = mix(nightColor, dayColor, blendFactor);
      }
    `
};

// Calculate sun position using solar calculations
function sunPosAt(dt: Date): [number, number] {
    const day = new Date(+dt).setUTCHours(0, 0, 0, 0);

    // Simplified solar calculation
    const dayOfYear = Math.floor((dt.getTime() - new Date(dt.getFullYear(), 0, 0).getTime()) / 86400000);

    // Mean anomaly
    const meanAnomaly = (2 * Math.PI / 365) * (dayOfYear - 81);

    // Equation of time approximation (in minutes)
    const equationOfTime = 9.87 * Math.sin(2 * meanAnomaly) - 7.53 * Math.cos(meanAnomaly) - 1.5 * Math.sin(meanAnomaly);

    // Solar declination
    const declination = 23.45 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));

    // Solar longitude
    const longitude = (day - dt.getTime()) / 864e5 * 360 - 180 - equationOfTime / 4;

    return [longitude, declination];
}

const WorldMap: React.FC = () => {
    const globeRef = useRef<GlobeMethods | undefined>(undefined);
    const globeContainerRef = useRef<HTMLDivElement | null>(null);

    const { width, height } = useResizeMap({ globeContainerRef });
    const { pathProps, satLabelProps } = useMapSatellites();
    const currentTime = useCurrentTime();

    const [config, setConfig] = useState<any>(null);
    const [globeMaterial, setGlobeMaterial] = useState<ShaderMaterial | undefined>();

    // Load textures and create shader material
    useEffect(() => {
        Promise.all([
            new TextureLoader().loadAsync('./earth-day.jpg'),
            new TextureLoader().loadAsync('./earth-night.jpg')
        ]).then(([dayTexture, nightTexture]) => {
            setGlobeMaterial(new ShaderMaterial({
                uniforms: {
                    dayTexture: { value: dayTexture },
                    nightTexture: { value: nightTexture },
                    sunPosition: { value: new Vector2() },
                    globeRotation: { value: new Vector2() }
                },
                vertexShader: dayNightShader.vertexShader,
                fragmentShader: dayNightShader.fragmentShader
            }));
        });
    }, []);

    // Update sun position based on current time
    useEffect(() => {
        if (globeMaterial) {
            const sunPos = sunPosAt(currentTime.toJSDate());
            globeMaterial.uniforms.sunPosition.value.set(sunPos[0], sunPos[1]);
        }
    }, [currentTime, globeMaterial]);

    // Fetch config (for the station label)
    useEffect(() => {
        window.ipcRenderer.invoke('get-config').then((cfg) => {
            setConfig(cfg);
        });
    }, []);

    const stationLabels = config
        ? [{ lat: config.station.lat, lng: config.station.lon, label: config.station.name }]
        : [];

    // Update globe rotation on zoom
    const handleZoom = useCallback(({ lat, lng }: { lat: number, lng: number }) => {
        if (globeMaterial) {
            globeMaterial.uniforms.globeRotation.value.set(lng, lat);
        }
    }, [globeMaterial]);

    return (
        <div
            ref={globeContainerRef}
            className="relative h-full flex-1 min-w-0 overflow-hidden"
        >
            <Globe
                ref={globeRef}
                {...pathProps}
                {...satLabelProps}
                labelsData={stationLabels}
                labelsTransitionDuration={0}
                globeMaterial={globeMaterial}
                backgroundImageUrl="./night-sky.png"
                labelText="label"
                labelSize={1.7}
                labelDotRadius={0.4}
                width={width}
                height={height}
                onZoom={handleZoom}
            />
            <TimeDisplay />
        </div>
    );
};

export default WorldMap;
