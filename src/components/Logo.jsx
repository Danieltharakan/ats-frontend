// Avenorr logo (transparent PNG in /public). Sized by the .logo-plate classes in index.css.
export default function Logo({ size = 'md', className = '' }) {
  return (
    <div className={`logo-plate ${size} ${className}`}>
      <img src="/logo.png" alt="Avenorr" />
    </div>
  );
}
