import { useTheme } from '../theme/theme.jsx';

export default function Background() {
  const { showBackground } = useTheme();
  if (!showBackground) return null;

  return (
    <>
      <div className="bg" aria-hidden="true" />
      <div className="bgGrain" aria-hidden="true" />
    </>
  );
}