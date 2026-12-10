import { useEffect, useRef } from 'react'

// Needs /public/fetus.png  (the transparent-style "light layer" image)
export default function FetusImage() {
  const ref = useRef(null)

  useEffect(() => {
    let mx = 0, my = 0, sx = 0, sy = 0, raf
    const onMove = (e) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1
      my = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove)
    const t0 = performance.now()
    const loop = () => {
      const t = (performance.now() - t0) / 1000
      sx += (mx - sx) * 0.06
      sy += (my - sy) * 0.06
      if (ref.current) {
        ref.current.style.transform =
          `translateY(${Math.sin(t * 0.9) * 10}px) rotateY(${-6 + sx * 7 + Math.sin(t * 0.5) * 2}deg) rotateX(${-sy * 4}deg)`
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <div
      className="pointer-events-none absolute right-0 top-0 z-0 opacity-40 md:right-[2vw] md:opacity-100"
      style={{ height: 'min(100vh, 820px)', aspectRatio: '505 / 550', perspective: 900 }}
    >
      <div ref={ref} className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
        <img
          src="/fetus.png" alt=""
          className="absolute inset-0 h-full w-full mix-blend-screen"
          style={{ filter: 'blur(22px) brightness(1.4)', opacity: 0.7, transform: 'translateZ(-40px) scale(1.03)' }}
        />
        <img
          src="/fetus.png" alt=""
          className="absolute inset-0 h-full w-full mix-blend-screen"
          style={{ filter: 'brightness(1.25) contrast(1.1)' }}
        />
      </div>
    </div>
  )
}
