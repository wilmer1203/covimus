import React, { useEffect, useRef, useState } from 'react';

const poster = '/assets/images/optimizadas/hero-proyectos.webp';
const video = '/assets/valores.mp4';

export default function ProjectsHero() {
  const [videoRequested, setVideoRequested] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const userChosePlayback = useRef(false);

  useEffect(() => {
    const canAutoplay = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
    let timer;
    function startAfterInitialLoad() {
      if (!canAutoplay.matches || navigator.connection?.saveData) return;
      timer = window.setTimeout(() => {
        if (canAutoplay.matches && !userChosePlayback.current) setVideoRequested(true);
      }, 650);
    }

    if (document.readyState === 'complete') startAfterInitialLoad();
    else window.addEventListener('load', startAfterInitialLoad, { once: true });
    return () => {
      window.removeEventListener('load', startAfterInitialLoad);
      window.clearTimeout(timer);
    };
  }, []);

  function toggleVideo() {
    userChosePlayback.current = true;
    setVideoPlaying(false);
    setVideoRequested((previous) => !previous);
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden bg-slate-950">
      <div className="absolute inset-0 z-0" aria-hidden="true">
        <img
          src={poster}
          alt=""
          loading="eager"
          fetchpriority="high"
          className={'absolute inset-0 w-full h-full object-cover grayscale ' + (videoPlaying ? 'opacity-0' : 'opacity-55')}
        />
        {videoRequested && (
          <video
            id="projects-hero-video"
            autoPlay
            loop
            muted
            playsInline
            preload="none"
            className={'absolute inset-0 w-full h-full object-cover grayscale ' + (videoPlaying ? 'opacity-55' : 'opacity-0')}
            onPlaying={() => setVideoPlaying(true)}
            onError={() => {
              setVideoPlaying(false);
              setVideoRequested(false);
            }}
          >
            <source src={video} type="video/mp4" />
          </video>
        )}
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-3 bg-slate-900/80 border border-white/10 backdrop-blur-md px-6 py-2 rounded-full mb-8 shadow-xl">
          <div className="flex h-3 w-3 relative" aria-hidden="true">
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C00000] opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#C00000]" />
          </div>
          <span className="text-sm font-black text-white tracking-[0.2em] uppercase">Plan de Obras</span>
        </div>
        <h1 className="text-4xl md:text-7xl lg:text-8xl font-black text-white mb-8 tracking-tighter leading-none">
          INFRAESTRUCTURA <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C00000] via-[#F0F0F0] to-[#C00000] drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
            ESTRATÉGICA
          </span>
        </h1>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900/85 px-4 py-2.5 text-sm font-bold text-white border border-white/30 hover:border-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          onClick={toggleVideo}
          aria-controls={videoRequested ? 'projects-hero-video' : undefined}
        >
          {videoRequested ? 'Detener video' : 'Reproducir video'}
        </button>
      </div>
    </section>
  );
}
