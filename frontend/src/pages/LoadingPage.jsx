import Logo from "@/components/layout/Logo";

export function LoadingPage() {
  return (
    <>
      <div className="grid min-h-screen place-items-center p-4">
        <div className="text-center">
          <Logo />
          <h2 className="text-xl font-semibold mb-4">Cargando...</h2>
        </div>
      </div>
    </>

  );
}
