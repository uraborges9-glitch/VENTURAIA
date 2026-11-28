import React from 'react';
import type { Metadata } from 'next';
import AdminWorkspace from './components/AdminWorkspace';

export const metadata: Metadata = {
  title: 'Acesso restrito',
  description: 'Área restrita.',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminVenturaPage() {
  return <AdminWorkspace />;
}
