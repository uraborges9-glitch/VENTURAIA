'use client';

import React, { useState } from 'react';
import { LockClosedIcon } from '@heroicons/react/24/outline';
import { adminApi } from './adminApi';

interface PinGateProps {
  configured: boolean;
  onAuthenticated: () => void;
}

export default function PinGate({ configured, onAuthenticated }: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      await adminApi.login(pin.trim());
      setPin('');
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#1B0B14] px-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-[-6rem] h-72 w-72 rounded-full bg-primary/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-[-5rem] h-80 w-80 rounded-full bg-accent/20 blur-3xl"
      />

      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-7 shadow-2xl backdrop-blur"
      >
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-ventura-hero text-white">
          <LockClosedIcon className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-extrabold tracking-tight text-white">Área restrita</h1>
        <p className="mt-1.5 text-sm text-white/60">
          Informe o PIN de acesso para comandar a Ventura IA.
        </p>

        <label htmlFor="admin-pin" className="mt-6 block text-xs font-semibold uppercase tracking-wider text-white/50">
          PIN de acesso
        </label>
        <input
          id="admin-pin"
          type="password"
          inputMode="text"
          autoComplete="off"
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          disabled={loading || !configured}
          className="mt-2 w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-base tracking-widest text-white outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
          placeholder="••••••"
        />

        {!configured && (
          <p className="mt-3 rounded-lg bg-warning/20 px-3 py-2 text-xs text-white/80">
            O PIN ainda não foi configurado no servidor.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-destructive/25 px-3 py-2 text-xs text-white">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !pin.trim() || !configured}
          className="mt-5 w-full rounded-xl bg-ventura-hero px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Verificando...' : 'Entrar no painel'}
        </button>
      </form>
    </div>
  );
}
