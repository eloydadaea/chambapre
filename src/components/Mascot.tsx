import { useState } from 'react';

interface MascotProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
  loading?: 'eager' | 'lazy';
}

const SIZE_CLASSES: Record<NonNullable<MascotProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-16 h-16',
  lg: 'w-28 h-28 sm:w-36 sm:h-36',
  xl: 'w-40 h-40 sm:w-48 sm:h-48',
};

/**
 * Mascota de ChambaPre (llama con lentes y lápiz detrás de la oreja).
 * Para usar tu propio PNG oficial, simplemente reemplaza `public/mascot-llama.png`.
 */
export function Mascot({
  size = 'lg',
  className = '',
  alt = 'Mascota de ChambaPre: llama con lentes y lápiz detrás de la oreja',
  loading = 'eager',
}: MascotProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-2xl bg-[#F3ECE0] border border-[#E7DFD1] flex flex-col items-center justify-center text-center p-2 ${className}`}
        aria-label={alt}
      >
        <span className="font-display font-extrabold text-[#C2590A] text-lg leading-none">CP</span>
        <span className="text-[10px] text-[#78716C] mt-0.5 leading-tight">Llama PNG</span>
      </div>
    );
  }

  return (
    <img
      src="/mascot-llama.png"
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setHasError(true)}
      className={`${SIZE_CLASSES[size]} object-cover rounded-2xl border border-[#E7DFD1] bg-[#FAF6EE] select-none ${className}`}
    />
  );
}
