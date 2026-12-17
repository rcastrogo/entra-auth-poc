import { NavLink } from 'react-router-dom';

export default function FeaturesPage() {

  const features = [
    {
      title: "Autenticación Multi-proveedor",
      description: "Soportamos Entra ID, Google y autenticación local con usuario/contraseña."
    },
    {
      title: "Panel de Control",
      description: "Gestiona tu cuenta desde un panel intuitivo y personalizable."
    },
    {
      title: "Gestión de Roles",
      description: "Sistema flexible de permisos adaptado a diferentes roles de usuario."
    },
    {
      title: "Registros de Auditoría",
      description: "Seguimiento completo de acciones para mayor seguridad y cumplimiento normativo."
    },
    {
      title: "API RESTful",
      description: "Acceso programático a través de una API bien documentada y segura."
    },
    {
      title: "Tema personalizable",
      description: "Interfaz adaptable con soporte para modo oscuro y claro."
    },
  ];

  return (
    <div className="mx-auto">
      <h1 className="text-4xl font-bold mb-4">Características</h1>
      <p className="text-lg text-muted-foreground mb-12">
        Descubre todo lo que nuestra plataforma puede hacer por ti.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature, idx) => (
          <div key={idx} className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
            <p className="text-sm text-muted-foreground">{feature.description}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 p-8 rounded-lg border border-border bg-background text-center">
        <h2 className="text-2xl font-bold mb-4">¿Quieres más?</h2>
        <p className="text-muted-foreground mb-4">
          Contáctanos para conocer sobre planes empresariales personalizados.
        </p>

        <NavLink
          to="/contact"
          className="inline-block px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition font-medium"
        >
          Contáctanos
        </NavLink>
      </div>

    </div>
  );
}
