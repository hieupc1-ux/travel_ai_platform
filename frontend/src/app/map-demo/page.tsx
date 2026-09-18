'use client';

import dynamic from 'next/dynamic';

const MapComponent = dynamic(() => import('@/components/MapComponent'), {
  ssr: false,
  loading: () => <div className="h-[420px] w-full rounded-2xl border border-slate-200 bg-slate-100 animate-pulse" />,
});

const sampleLocations = [
  { id: '1', lat: 11.9404, lng: 108.4421, name: 'Hồ Xuân Hương', category: 'ATTRACTION' },
  { id: '2', lat: 11.9514, lng: 108.4387, name: 'Bếp 3 Mùa', category: 'RESTAURANT' },
  { id: '3', lat: 11.9516, lng: 108.4572, name: 'Le Chalet', category: 'ATTRACTION' },
  { id: '4', lat: 11.9398, lng: 108.4418, name: 'Café Gió', category: 'CAFE' },
];

export default function MapDemoPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-4 text-3xl font-bold text-slate-900">Map Demo</h1>
      <MapComponent locations={sampleLocations} />
    </div>
  );
}
