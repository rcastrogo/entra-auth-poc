import { useNavigate } from "react-router-dom";


export default function AboutPage() {

  const navigate = useNavigate();

  return (
    <div className="mx-auto">
      <h1 className="text-4xl font-bold mb-6">Sobre nosotros</h1>

      <div className="prose prose-invert max-w-none">
        <p className="text-lg text-muted-foreground mb-6">
          Somos una empresa dedicada a proporcionar soluciones de autenticación y gestión de acceso
          seguras y confiables para aplicaciones modernas.
        </p>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4">Nuestra misión</h2>
          <p className="text-muted-foreground">
            Simplificar la gestión de identidades digitales manteniendo los más altos estándares
            de seguridad. Creemos que la autenticación debe ser segura, intuitiva y accesible para todos.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4">Nuestros valores</h2>
          <ul className="space-y-3 text-muted-foreground">
            <li className="flex gap-3">
              <span className="text-primary font-bold">•</span>
              <span><strong>Seguridad:</strong> Protegemos tus datos como si fueran propios.</span>
            </li>
            <li className="flex gap-3">
              <span className="text-primary font-bold">•</span>
              <span><strong>Transparencia:</strong> Comunicamos claramente cómo funcionamos.</span>
            </li>
            <li className="flex gap-3">
              <span className="text-primary font-bold">•</span>
              <span><strong>Innovación:</strong> Mejoramos continuamente nuestros servicios.</span>
            </li>
            <li className="flex gap-3">
              <span className="text-primary font-bold">•</span>
              <span><strong>Confiabilidad:</strong> Mantenemos el servicio disponible 24/7.</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-4">Contacto</h2>
          <p className="text-muted-foreground">
            ¿Preguntas? Visita nuestra página de <a 
              href="/contact" 
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className="text-primary hover:underline">
                contacto
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}
