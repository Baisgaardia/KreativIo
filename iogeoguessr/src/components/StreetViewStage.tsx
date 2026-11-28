import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { GameLocation } from '../config/locations';

interface StreetViewStageProps {
  location: GameLocation;
  isLocked?: boolean;
  reloadKey?: number;
  onReload?: () => void;
}

/**
 * Fuldskærmsvisning til Google Street View-iframe.
 * Luftfoto-tilstanden er fjernet, så lokationen kun kan afgøres via Street View og OECD-nøgletal.
 * Genindlæsning genåbner udelukkende det præcis samme Street View-punkt uden at skifte lokation.
 */
export function StreetViewStage({
  location,
  isLocked = false,
  reloadKey = 0,
  onReload,
}: StreetViewStageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSlowLoad, setIsSlowLoad] = useState(false);

  const iframeKey = `${location.id}-${location.streetViewEmbedUrl}-${reloadKey}`;

  useEffect(() => {
    setIsLoading(true);
    setIsSlowLoad(false);

    const slowTimer = window.setTimeout(() => {
      setIsSlowLoad(true);
    }, 6000);

    return () => {
      window.clearTimeout(slowTimer);
    };
  }, [iframeKey]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#060911]">
      <div
        className={`h-full w-full transition-all duration-500 ${
          isLocked ? 'pointer-events-none scale-105 brightness-[0.28] blur-2xl' : ''
        }`}
      >
        <iframe
          key={iframeKey}
          src={location.streetViewEmbedUrl}
          title="Google Street View af ukendt OECD-land"
          className="h-full w-full border-0"
          loading="eager"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={() => {
            setIsLoading(false);
            setIsSlowLoad(false);
          }}
        />
      </div>

      {/* Diskret indlæsningsbesked indtil Google Street View-iframen svarer */}
      {isLoading && !isLocked && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#060911]/85 px-4 text-center backdrop-blur-sm">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-700/90 bg-[#0D1424]/95 px-4 py-2.5 text-xs font-medium text-slate-200 shadow-xl">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            <span>Indlæser Street View…</span>
          </div>

          {isSlowLoad && onReload && (
            <button
              type="button"
              onClick={onReload}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#101829] px-3.5 py-2 text-xs font-semibold text-slate-100 shadow-lg transition hover:border-emerald-500/50 hover:text-emerald-200"
            >
              <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
              <span>Genindlæs Street View</span>
            </button>
          )}
        </div>
      )}

      {/* Diskret øverste gradient-maske, så Google-embeddets øverste adressefelt ikke afslører landet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b from-[#090D16] via-[#090D16]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 h-28 w-80 bg-gradient-to-br from-[#090D16] via-[#090D16]/90 to-transparent"
      />
    </div>
  );
}
