'use client';

import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, LayersControl, LayerGroup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { supabase } from '@/lib/supabaseClient';

const redIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
const blueIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
const orangeIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

type MapPin = {
    id: string;
    title: string;
    category: string;
    latitude: number;
    longitude: number;
    risk_level: number;
    details: string;
};

export default function MapSystem({ villageId }: { villageId: string }) {
    const [pins, setPins] = useState<MapPin[]>([]);

    useEffect(() => {
        async function fetchPins() {
            if (!villageId) return;
            const { data } = await supabase.from('map_pins').select('*').eq('village_id', villageId);
            if (data) setPins(data);
        }
        fetchPins();
    }, [villageId]);

    const learningBases = pins.filter(p => p.category === 'learning_base');
    const vulnerables = pins.filter(p => ['elderly_home', 'disabled_home'].includes(p.category));
    const riskZones = pins.filter(p => p.category === 'risk_zone');

    return (
        <div style={{ height: 'calc(100vh - 200px)', width: '100%', borderRadius: '16px', overflow: 'hidden', zIndex: 0, position: 'relative', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
            <MapContainer center={[16.004, 103.003]} zoom={14} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
                />

                <LayersControl position="topright">
                    <LayersControl.Overlay checked name="แหล่งเรียนรู้ (ปราชญ์ชาวบ้าน)">
                        <LayerGroup>
                            {learningBases.map(pin => (
                                <Marker key={pin.id} position={[pin.latitude, pin.longitude]} icon={blueIcon}>
                                    <Popup>
                                        <strong>{pin.title}</strong><br />{pin.details}
                                    </Popup>
                                </Marker>
                            ))}
                        </LayerGroup>
                    </LayersControl.Overlay>

                    <LayersControl.Overlay checked name="กลุ่มเปราะบาง (ผู้สูงอายุ/ผู้พิการ)">
                        <LayerGroup>
                            {vulnerables.map(pin => (
                                <Marker key={pin.id} position={[pin.latitude, pin.longitude]} icon={orangeIcon}>
                                    <Popup>
                                        <strong>{pin.title}</strong><br />{pin.details}
                                    </Popup>
                                </Marker>
                            ))}
                        </LayerGroup>
                    </LayersControl.Overlay>

                    <LayersControl.Overlay checked name="พื้นที่เสี่ยง (Heatmap)">
                        <LayerGroup>
                            {riskZones.map(pin => (
                                <CircleMarker
                                    key={pin.id}
                                    center={[pin.latitude, pin.longitude]}
                                    pathOptions={{ color: 'red', fillColor: '#f03', fillOpacity: 0.5 }}
                                    radius={pin.risk_level * 5}
                                >
                                    <Popup>
                                        <strong>{pin.title}</strong><br />Risk Level: {pin.risk_level}<br />{pin.details}
                                    </Popup>
                                </CircleMarker>
                            ))}
                        </LayerGroup>
                    </LayersControl.Overlay>
                </LayersControl>
            </MapContainer>
        </div>
    );
}
