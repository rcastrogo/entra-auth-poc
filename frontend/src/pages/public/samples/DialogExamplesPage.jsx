import { Button, Card, SectionHeader, useToast } from '@/components/ui/ui';
import { dialogService, literals } from '../../../services/dialog.service';

const SIZES = ['sm', 'md', 'lg', 'xl', 'fullscreen'];

const LARGE_MESSAGE = `¿Seguro que quieres continuar?

Esta acción puede tener consecuencias importantes y no se puede deshacer.

- Los cambios sin guardar se perderán.
- Los procesos relacionados se detendrán de inmediato.
- Los usuarios de este recurso pueden sufrir interrupciones.

¿Quieres continuar de todos modos?`;

const HTML_MESSAGE = `
  <div class="flex w-full flex-col items-center gap-4">
    <h2 class="text-4xl font-bold">Esto es HTML</h2>
    <p class="w-full rounded-md border p-4">Mensaje de prueba con <strong>HTML</strong> embebido.</p>
  </div>
`;

const USERS = [
  { id: 101, name: 'John Doe' },
  { id: 102, name: 'Jane Smith' },
  { id: 103, name: 'Albert Johnson' },
  { id: 104, name: 'Mary Williams' },
];

const longList = (
  <ul className="divide-y p-2 text-left">
    {Array.from({ length: 12 }, (_, i) => (
      <li key={i} className="flex items-center gap-3 py-3">
        <Button size="sm">{i + 1}</Button>
        <div>
          <p className="font-medium">Elemento {i + 1}</p>
          <p className="text-sm text-muted-foreground">
            Descripción larga para forzar el crecimiento vertical y comprobar el scroll del diálogo.
          </p>
        </div>
      </li>
    ))}
  </ul>
);

function openStacked(level = 1) {
  dialogService.showDialog({
    title: `Diálogo ${level}`,
    size: 'sm',
    message: (
      <div className="flex justify-center gap-2 py-4">
        <Button size="sm" onClick={() => openStacked(level + 1)}>Abrir otro</Button>
        <Button size="sm" variant="outline" onClick={() => dialogService.forceClose()}>
          Cerrar todos
        </Button>
      </div>
    ),
  });
}

function openTemplate(size) {
  dialogService.showDialog({
    title: 'Modo plantilla',
    size,
    message: (
      <div className="space-y-3 py-2">
        <div className="h-1 overflow-hidden rounded-full bg-muted">
          <div className="dlg-progress h-full bg-destructive" />
        </div>
        <p>Diálogo con contenido JSX y tamaño {size}.</p>
      </div>
    ),
  });
}

function openHtmlList(size) {
  dialogService.showDialog({
    title: 'Contenido largo',
    subTitle: 'Lista para probar el scroll vertical. Escape y clic fuera no lo cierran.',
    message: longList,
    disableClose: true,
    size,
  });
}

export default function DialogExamplesPage() {
  const toast = useToast();

  const showError = () => {
    dialogService.showError('Algo ha fallado al guardar los datos.', {
      title: 'Error',
      onClose: () => setTimeout(showHtml, 500),
    });
    dialogService.showError('Algo ha fallado al guardar los datos 55555.', { title: 'Error 55555' });
  };

  const showHtml = () =>
    dialogService.showDialog({ title: 'Prueba HTML', message: HTML_MESSAGE, asHtml: true, autoCloseMs: 5500 });

  const showConfirm = async () => {
    const ok = await dialogService.confirm('¿Quieres eliminar este elemento?', {
      title: 'Eliminar elemento',
      literals: literals.noYes,
    });
    toast.success(`Resultado de confirm: ${ok}`);
  };

  const openSettings = () =>
    dialogService.showDialog({
      title: 'Configuración de usuario',
      message: HTML_MESSAGE,
      asHtml: true,
      showConfirmButton: true,
      literals: literals.cancelYes,
      onConfirm: (sender) => {
        confirmSave(sender);
        return false; // sigue abierto hasta terminar de grabar
      },
    });

  const confirmSave = async (opener) => {
    const ok = await dialogService.confirm('¿Seguro que quieres sobrescribir los datos?', {
      title: 'Confirmación crítica',
      literals: literals.noYes,
    });
    if (ok) dialogService.showLoading('Grabando', { autoCloseMs: 5000, onClose: opener.close });
  };

  const selectUser = () =>
    dialogService.showDialog({
      title: 'Selección de usuario',
      showConfirmButton: true,
      message: (
        <div className="flex max-h-44 flex-col gap-3 p-2 text-left">
          {USERS.map((u) => (
            <label key={u.id} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="selectedUser" value={u.id} className="accent-primary" />
              {u.name} (ID: {u.id})
            </label>
          ))}
        </div>
      ),
      onConfirm: (sender) => {
        const id = Number(sender.getContainer()?.querySelector('input:checked')?.value);
        if (id) {
          dialogService.showLoading('Cargando', {
            autoCloseMs: 5000,
            onClose: () => toast.success(`Usuario seleccionado: ${id}`),
          });
          return true;
        }
        const message = 'Debes seleccionar algún elemento, melón!!!';
        dialogService.showError(message).afterOpen(() => console.log(message));
        sender.setFeedback(message);
        setTimeout(() => sender.setFeedback(''), 1500);
        return false;
      },
    });

  const sections = [
    {
      title: 'Alertas',
      actions: [
        ['Info (se cierra sola)', () =>
          dialogService.showInfo('Este aviso se cierra automáticamente.', {
            autoCloseMs: 1500,
            onClose: () => toast.success('Info cerrada'),
          })],
        ['Éxito', () => dialogService.showSuccess('Datos guardados.')],
        ['Aviso (confirmar)', () =>
          dialogService.showWarning(<p className="whitespace-pre-line text-left">{LARGE_MESSAGE}</p>, {
            title: 'Se requiere confirmación',
            showConfirmButton: true,
            onConfirm: () => toast.success('Confirmado'),
            onCancel: () => toast.error('Cancelado'),
          })],
        ['Error (dos apilados)', showError],
        ['Pregunta', () =>
          dialogService.showQuestion('¿Continuar?', {
            confirmButtonVariant: 'destructive',
            onConfirm: () => toast.success('Continuamos'),
          })],
        ['Confirm (Promise)', showConfirm],
      ],
    },
    { title: 'Tamaños con JSX', actions: SIZES.map((s) => [s, () => openTemplate(s)]) },
    {
      title: 'Contenido largo',
      actions: ['xl', 'fullscreen'].map((s) => [s, () => openHtmlList(s)]),
    },
    {
      title: 'Flujos y servicio',
      actions: [
        ['Configuración', openSettings],
        ['Seleccionar usuario', selectUser],
        ['Apilar diálogos', () => openStacked()],
        ['HTML (5,5 s)', showHtml],
        ['Guardar en backend', () =>
          dialogService.showQuestion('¿Guardar los cambios?', {
            onConfirm: async () => {
              await new Promise((r) => setTimeout(r, 2500)); // simula la API
              toast.success('Guardado');
            },
          })],
        ['Barra de progreso', () => dialogService.showProgressBar(5000)],
        ['Cargando pulse', () => dialogService.showLoading(
          'Aplicando cambios...', {
            autoCloseMs: 3000,
            mode: 'pulse',
          })
        ],
        [ 'Cargando', () => dialogService.showLoading(
          'Aplicando cambios...', {
            autoCloseMs: 3000,
            mode: '',
          })
        ]
      ],
    },
  ];

  return (
    <div className="mx-auto space-y-4 p-4">
      <h1 className="text-3xl font-bold">Ejemplos de dialogService</h1>
      <p className="text-muted-foreground">
        Referencia práctica de cómo usar el servicio de diálogos <code className="bg-muted px-2 py-1 rounded text-sm">dialogService</code> en distintos escenarios.
      </p>
      {sections.map(({ title, actions }) => (
        <Card key={title}>
          <SectionHeader title={title} />
          <div className="flex flex-wrap gap-2">
            {actions.map(([label, onClick]) => (
              <Button key={label} variant="outline" onClick={onClick}>{label}</Button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
