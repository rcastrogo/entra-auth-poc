import {
  Icon, Card, Button, SectionHeader, Badge, EmptyState, LoadingState, ErrorBanner,
  Field, Input, Textarea, Select, Switch, Checkbox, Modal, ConfirmDialog, useToast
} from '../../components/ui';

export default function ContactPage() {
  return (
    <div className="mx-auto">
      <h1 className="text-4xl font-bold mb-4">Contáctanos</h1>
      <p className="text-lg text-muted-foreground mb-12">
        ¿Tienes preguntas o sugerencias? Nos encantaría escucharte.
      </p>

      <Card className="mb-8">
        <form className="space-y-6">
          <Field label="Nombre" htmlFor="username" hint="Introduce tu nombre de usuario">
            <Input
              id="username"
              placeholder="Tu nombre"
              onChange={(e) => console.log(e.target.value)}
            />
          </Field>

          <Field label="Email" htmlFor="email" hint="Introduce tu correo electrónico">
            <Input
              id="email"
              type="email"
              placeholder="tu@email.com"
              onChange={(e) => console.log(e.target.value)}
            />
          </Field>

          <Field label="Asunto" htmlFor="subject" hint="Introduce el asunto de tu consulta">
            <Input
              id="subject"
              placeholder="Asunto de tu consulta"
              onChange={(e) => console.log(e.target.value)}
            />
          </Field>

          <Field label="Mensaje" htmlFor="message" hint="Escribe tu mensaje">
            <Textarea
              id="message"
              placeholder="Tu mensaje..."
              rows="6"
              onChange={(e) => console.log(e.target.value)}
            />
          </Field>

          <Button variant="primary" type="submit" className="w-full">
            Enviar mensaje
          </Button>

        </form>
      </Card>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-semibold mb-2">Email</h3>
          <p className="text-sm text-muted-foreground">
            <a href="mailto:info@example.com" className="text-primary hover:underline">
              info@example.com
            </a>
          </p>
        </Card>

        <Card>
          <h3 className="font-semibold mb-2">Horario</h3>
          <p className="text-sm text-muted-foreground">
            Lunes a Viernes: 9:00 - 18:00<br />
            Sábado y Domingo: Cerrado
          </p>
        </Card>

      </div>
    </div>
  );
}
