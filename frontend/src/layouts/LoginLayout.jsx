import { Outlet } from 'react-router-dom';

export default function LoginLayout() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Outlet />
    </main>
  );
}
