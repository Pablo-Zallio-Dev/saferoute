'use client';

import dynamic from 'next/dynamic';
import { useEffect } from 'react';

const Mapa = dynamic(() => import('./Mapa'), {
  ssr: false,
});

export default function MapaContainer() {
  return <Mapa />;
}
