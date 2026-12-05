export function PianoMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="12" fill="#f3f0e9" />
      <path d="M11 15h42v35H11z" fill="#fffdf9" stroke="#1f1d1a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M21.5 15v35M32 15v35M42.5 15v35" stroke="#1f1d1a" strokeWidth="2" />
      <path d="M12.5 40h8v8.5h-8z" fill="#9b3d42" />
      <path d="M18 15h7v21h-7zM28.5 15h7v21h-7zM39 15h7v21h-7z" fill="#1f1d1a" />
    </svg>
  );
}
