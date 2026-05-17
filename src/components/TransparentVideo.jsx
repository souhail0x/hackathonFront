import React, { useRef, useEffect } from 'react';

const TransparentVideo = ({ src, className, colorToTransparent = 'black' }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let animationFrameId;

    const processFrame = () => {
      if (video.paused || video.ended) {
        animationFrameId = requestAnimationFrame(processFrame);
        return;
      }

      if (video.videoWidth > 0 && video.videoHeight > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const length = frame.data.length;

        // Auto-detect background color from the top-left pixel
        const keyR = frame.data[0];
        const keyG = frame.data[1];
        const keyB = frame.data[2];

        for (let i = 0; i < length; i += 4) {
          const r = frame.data[i];
          const g = frame.data[i + 1];
          const b = frame.data[i + 2];

          // Calculate distance from key color (Chroma Keying)
          const diff = Math.abs(r - keyR) + Math.abs(g - keyG) + Math.abs(b - keyB);
          
          const threshold = 100; // Tolerance for color matching
          const ramp = 50;

          if (diff < threshold) {
            frame.data[i + 3] = 0;
          } else if (diff < threshold + ramp) {
            frame.data[i + 3] = ((diff - threshold) / ramp) * 255;
          }
        }

        ctx.putImageData(frame, 0, 0);
      }
      animationFrameId = requestAnimationFrame(processFrame);
    };

    const startProcessing = () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(processFrame);
    };

    video.addEventListener('play', startProcessing);
    video.addEventListener('playing', startProcessing);
    video.addEventListener('canplay', () => video.play().catch(() => {}));

    if (!video.paused) {
      startProcessing();
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      video.removeEventListener('play', startProcessing);
      video.removeEventListener('playing', startProcessing);
    };
  }, [colorToTransparent, src]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <video
        ref={videoRef}
        src={src}
        autoPlay
        loop
        muted
        playsInline
        crossOrigin="anonymous"
        className="hidden"
      />
      <canvas
        ref={canvasRef}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export default TransparentVideo;
