import { useState } from 'react';
import { Badge, Button, Card, Field, Input, SectionHeader, useToast } from '@/components/ui/ui';
import { PopoverTrigger } from '@/components/ui/PopoverTrigger';

/* ==============================================================
   Contenidos con estado
   (si el contenido usa hooks, va en su propio componente:
    `content` se invoca como función, no se monta como componente)
   ============================================================== */

function RenameForm({ close }) {
  const toast = useToast();
  const [name, setName] = useState('Informe trimestral');

  const save = () => {
    if (!name.trim()) return;
    toast.success(`Renombrado a «${name.trim()}»`);
    close();
  };

  return (
    <div className="space-y-3">
      <Field label="Nombre" htmlFor="rename-input">
        <Input
          id="rename-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={close}>Cancelar</Button>
        <Button size="sm" onClick={save} disabled={!name.trim()}>Guardar</Button>
      </div>
    </div>
  );
}

function DeleteConfirm({ close }) {
  const toast = useToast();

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">¿Eliminar este elemento?</p>
      <p className="text-sm text-muted-foreground">Esta acción no se puede deshacer.</p>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={close}>Cancelar</Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => {
            toast.success('Elemento eliminado');
            close();
          }}
        >
          Eliminar
        </Button>
      </div>
    </div>
  );
}

/* ==============================================================
   Escenarios
   ============================================================== */

const placements = [
  ['', 'Por defecto'],
  ['bottom-end', 'bottom-end'],
  ['top-end', 'top-end'],
  ['top-start', 'top-start'],
  ['right-start', 'right-start'],
  ['right-end', 'right-end'],
  ['left-end', 'left-end'],
  ['bottom-start', 'bottom-start'],
  ['left-start', 'left-start'],

];

const sections = [
  {
    title: '1. Click básico',
    description: 'Se abre y se cierra con click. Esc o click fuera también lo cierran y el foco vuelve al botón.',
    demo: (
      <PopoverTrigger
        content={
          <div className="space-y-1">
            <p className="text-sm font-medium">Sincronización</p>
            <p className="text-sm text-muted-foreground">
              Los datos se actualizan automáticamente cada 5 minutos.
            </p>
          </div>
        }
      >
        <Button variant="outline">Ver información</Button>
      </PopoverTrigger>
    ),
  },
  {
    title: '2. Hover (vista previa)',
    description: 'Se abre al pasar el ratón y se cierra con un pequeño retardo, así se puede cruzar al popover.',
    demo: (
      <PopoverTrigger
        trigger="hover"
        content={
          <div className="space-y-1">
            <p className="text-sm font-medium">Raúl Castro</p>
            <p className="text-sm text-muted-foreground">Administrador · último acceso hoy</p>
            <Badge variant="success">Activo</Badge>
          </div>
        }
      >
        <Badge variant="primary" className="cursor-default">@rcastro</Badge>
      </PopoverTrigger>
    ),
  },
  {
    title: '3. Hover + click (both)',
    description: 'El hover muestra una ayuda rápida; un click la fija para poder interactuar con ella.',
    demo: (
      <PopoverTrigger
        trigger="both"
        content={({ close }) => (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Las contraseñas deben tener entre 12 y 128 caracteres.
            </p>
            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={close}>Entendido</Button>
            </div>
          </div>
        )}
      >
        <Button variant="outline">Requisitos de contraseña</Button>
      </PopoverTrigger>
    ),
  },
  {
    title: '4. Posiciones',
    description: 'Cada botón usa un placement distinto. Si no cabe, el panel se reposiciona dentro de la ventana.',
    demo: placements.map(([placement, label]) => (
      <PopoverTrigger
        key={label}
        trigger="hover"
        placement={placement}
        content={<p className="text-sm">placement: <code>{placement || "''"}</code></p>}
      >
        <Button variant="outline">{label}</Button>
      </PopoverTrigger>
    )),
  },
  {
    title: '5. Formulario',
    description: 'Contenido con estado propio. Recibe close() para cerrarse al guardar o cancelar.',
    demo: (
      <PopoverTrigger content={({ close }) => <RenameForm close={close} />} className="w-72">
        <Button variant="outline">Renombrar</Button>
      </PopoverTrigger>
    ),
  },
  {
    title: '6. Confirmación',
    description: 'Alternativa ligera a un modal para acciones destructivas.',
    demo: (
      <PopoverTrigger placement="bottom-end" content={({ close }) => <DeleteConfirm close={close} />}>
        <Button variant="destructive">Eliminar</Button>
      </PopoverTrigger>
    ),
  },
];

export default function PopoverExamplesPage() {
  return (
    <div className="mx-auto space-y-4 p-4">
      <h1 className="text-3xl font-bold">Ejemplos de Popover</h1>
      <p className="text-muted-foreground">
        Referencia práctica de cómo usar el componente <code className="bg-muted px-2 py-1 rounded text-sm">PopoverTrigger</code> en distintos escenarios.
      </p>
      {sections.map(({ title, description, demo }) => (
        <Card key={title}>
          <SectionHeader title={title} description={description} />
          <div className="flex flex-wrap items-center gap-2">{demo}</div>
        </Card>
      ))}
    </div>
  );
}