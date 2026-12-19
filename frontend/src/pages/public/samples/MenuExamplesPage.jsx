import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive, ArrowUpDown, ChevronDown, CircleHelp, ClipboardPaste, Copy, Download,
  FileImage, FilePlus, FileSpreadsheet, FileText, Filter, FolderOpen, Info, Keyboard,
  Link, LogOut, Mail, Monitor, Moon, MoreHorizontal, MoreVertical,
  Pencil, Printer, Redo2, Save, Scissors, Search, Settings, Share2, Shield,
  Star, Sun, Tag, Trash2, Undo2, User, Users, ZoomIn, ZoomOut,
} from 'lucide-react';
import { Badge, Button, Card, Field, Input, SectionHeader, useToast } from '@/components/ui/ui';
import { MenuTrigger } from '@/components/ui/MenuTrigger';
import { useTheme } from '@/theme/theme';

/* ==============================================================
   Utilidades de la página
   ============================================================== */

const ico = (IconCmp) => <IconCmp className="size-4 shrink-0" aria-hidden="true" />;

// Etiqueta con atajo de teclado alineado a la derecha.
const withKbd = (text, keys) => (
  <span className="flex items-center justify-between gap-6">
    <span>{text}</span>
    <kbd className="font-sans text-xs text-muted-foreground">{keys}</kbd>
  </span>
);

const radioIcon = (selected) => (selected ? 'check' : 'none');

function TriggerButton({ children, variant = 'outline', ...props }) {
  return (
    <Button variant={variant} {...props}>
      <span className="inline-flex items-center gap-2">
        {children}
        <ChevronDown className="size-4 opacity-60" />
      </span>
    </Button>
  );
}

/* ==============================================================
   Contenidos de popover con estado
   (si el contenido usa hooks, va en su propio componente:
    `popover` se invoca como función, no se monta como componente)
   ============================================================== */

function RenameForm({ close, initial = 'Informe trimestral' }) {
  const toast = useToast();
  const [name, setName] = useState(initial);

  const save = () => {
    if (!name.trim()) return;
    toast.success(`Renombrado a «${name.trim()}»`);
    close();
  };

  return (
    <div className="space-y-3">
      <Field label="Nuevo nombre" htmlFor="menu-rename-input">
        <Input
          id="menu-rename-input"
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

function InviteForm({ close }) {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const send = () => {
    if (!valid) return;
    toast.success(`Invitación enviada a ${email}`);
    close();
  };

  return (
    <div className="space-y-3">
      <Field label="Email" htmlFor="menu-invite-input" hint="Recibirá acceso de solo lectura.">
        <Input
          id="menu-invite-input"
          type="email"
          placeholder="persona@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={close}>Cancelar</Button>
        <Button size="sm" onClick={send} disabled={!valid}>Invitar</Button>
      </div>
    </div>
  );
}

const TAGS = [
  { id: 'urgent', label: 'Urgente', color: 'bg-red-500' },
  { id: 'review', label: 'En revisión', color: 'bg-amber-500' },
  { id: 'done', label: 'Terminado', color: 'bg-emerald-500' },
  { id: 'idea', label: 'Idea', color: 'bg-sky-500' },
];

function TagPicker({ close, value, onChange }) {
  const [selected, setSelected] = useState(value);
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">Etiquetas</p>
      <div className="space-y-1">
        {TAGS.map((t) => (
          <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-muted">
            <input
              type="checkbox"
              className="accent-primary"
              checked={selected.includes(t.id)}
              onChange={() => toggle(t.id)}
            />
            <span className={`size-2.5 rounded-full ${t.color}`} />
            {t.label}
          </label>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={close}>Cancelar</Button>
        <Button size="sm" onClick={() => { onChange(selected); close(); }}>Aplicar</Button>
      </div>
    </div>
  );
}

function DeleteConfirm({ close, what = 'este elemento', onConfirm }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">¿Eliminar {what}?</p>
      <p className="text-sm text-muted-foreground">Esta acción no se puede deshacer.</p>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={close}>Cancelar</Button>
        <Button size="sm" variant="destructive" onClick={() => { onConfirm(); close(); }}>Eliminar</Button>
      </div>
    </div>
  );
}

const PropertiesInfo = (
  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
    <dt className="text-muted-foreground">Tipo</dt><dd>Documento PDF</dd>
    <dt className="text-muted-foreground">Tamaño</dt><dd>2,4 MB</dd>
    <dt className="text-muted-foreground">Creado</dt><dd>12/11/2026</dd>
    <dt className="text-muted-foreground">Propietario</dt><dd>Raúl Castro</dd>
  </dl>
);

const KEYBOARD_HELP = [
  ['↓ (sobre el botón)', 'Abre el menú'],
  ['↑ / ↓', 'Mueve el foco entre ítems (en bucle)'],
  ['Inicio / Fin', 'Primer / último ítem'],
  ['→', 'Abre el submenú o popover del ítem'],
  ['←', 'Cierra el submenú y vuelve al padre'],
  ['Enter / Espacio', 'Ejecuta la acción del ítem'],
  ['Esc', 'Cierra el nivel actual y devuelve el foco'],
  ['Tab', 'Cierra todo el menú'],
];

const KeyboardTable = (
  <table className="text-sm">
    <tbody>
      {KEYBOARD_HELP.map(([key, desc]) => (
        <tr key={key}>
          <td className="py-0.5 pr-4"><kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-xs">{key}</kbd></td>
          <td className="py-0.5 text-muted-foreground">{desc}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/* ==============================================================
   Demos
   ============================================================== */

// 1 · Menú desde un botón
function BasicMenuDemo() {
  const toast = useToast();
  const items = [
    { id: 'new', label: 'Nuevo', icon: 'plus', action: () => toast.success('Nuevo elemento') },
    { id: 'dup', label: 'Duplicar', icon: ico(Copy), action: () => toast.success('Duplicado') },
    { id: 'edit', label: 'Editar', icon: 'edit', action: () => toast.success('Editando…') },
    { id: 'archive', label: 'Archivar', icon: ico(Archive), separator: true, action: () => toast.success('Archivado') },
    { id: 'delete', label: 'Eliminar (sin permisos)', icon: 'trash', disabled: true },
  ];

  return (
    <>
      <MenuTrigger items={items}>
        <TriggerButton>Acciones</TriggerButton>
      </MenuTrigger>
      <MenuTrigger items={items}>
        <Button>Botón primario</Button>
      </MenuTrigger>
      <MenuTrigger items={items}>
        <Button variant="ghost" size="icon" aria-label="Más acciones"><MoreVertical className="size-4" /></Button>
      </MenuTrigger>
    </>
  );
}

// 2 · Barra de menú principal
const RECENT_FILES = ['Presupuesto 2027.xlsx', 'Acta reunión.docx', 'Logo final.png'];

function MenuBarDemo() {
  const toast = useToast();
  const [view, setView] = useState('grid');
  const [zoom, setZoom] = useState(100);
  const [sidebar, setSidebar] = useState(true);
  const say = (msg) => () => toast.success(msg);

  const menus = [
    {
      label: 'Archivo',
      items: [
        {
          id: 'new', label: 'Nuevo', icon: ico(FilePlus), children: [
            { id: 'doc', label: 'Documento', icon: ico(FileText), action: say('Nuevo documento') },
            { id: 'sheet', label: 'Hoja de cálculo', icon: ico(FileSpreadsheet), action: say('Nueva hoja de cálculo') },
            { id: 'img', label: 'Imagen', icon: ico(FileImage), action: say('Nueva imagen') },
          ],
        },
        { id: 'open', label: withKbd('Abrir…', 'Ctrl+O'), icon: ico(FolderOpen), action: say('Abrir archivo') },
        {
          id: 'recent', label: 'Abrir reciente', icon: 'none', children: RECENT_FILES.map((f) => (
            { id: f, label: f, action: say(`Abriendo ${f}`) }
          )),
        },
        { id: 'save', label: withKbd('Guardar', 'Ctrl+S'), icon: ico(Save), separator: true, action: say('Guardado') },
        {
          id: 'export', label: 'Exportar como', icon: ico(Download), children: [
            { id: 'pdf', label: 'PDF', action: say('Exportado a PDF') },
            { id: 'csv', label: 'CSV', action: say('Exportado a CSV') },
            { id: 'png', label: 'Imagen PNG', action: say('Exportado a PNG') },
          ],
        },
        { id: 'print', label: withKbd('Imprimir…', 'Ctrl+P'), icon: ico(Printer), separator: true, action: say('Imprimiendo…') },
      ],
    },
    {
      label: 'Editar',
      items: [
        { id: 'undo', label: withKbd('Deshacer', 'Ctrl+Z'), icon: ico(Undo2), action: say('Deshacer') },
        { id: 'redo', label: withKbd('Rehacer', 'Ctrl+Y'), icon: ico(Redo2), disabled: true },
        { id: 'cut', label: withKbd('Cortar', 'Ctrl+X'), icon: ico(Scissors), separator: true, action: say('Cortado') },
        { id: 'copy', label: withKbd('Copiar', 'Ctrl+C'), icon: ico(Copy), action: say('Copiado') },
        { id: 'paste', label: withKbd('Pegar', 'Ctrl+V'), icon: ico(ClipboardPaste), action: say('Pegado') },
        {
          id: 'find', label: withKbd('Buscar…', 'Ctrl+F'), icon: ico(Search), separator: true,
          popover: ({ close }) => <FindForm close={close} />,
        },
      ],
    },
    {
      label: 'Ver',
      items: [
        { id: 'grid', label: 'Cuadrícula', icon: radioIcon(view === 'grid'), selected: view === 'grid', action: () => setView('grid') },
        { id: 'list', label: 'Lista', icon: radioIcon(view === 'list'), selected: view === 'list', action: () => setView('list') },
        {
          id: 'zoom', label: `Zoom (${zoom}%)`, icon: ico(ZoomIn), separator: true, children: [
            { id: 'in', label: withKbd('Acercar', 'Ctrl++'), icon: ico(ZoomIn), disabled: zoom >= 200, action: () => setZoom((z) => z + 25) },
            { id: 'out', label: withKbd('Alejar', 'Ctrl+-'), icon: ico(ZoomOut), disabled: zoom <= 50, action: () => setZoom((z) => z - 25) },
            { id: 'reset', label: withKbd('Tamaño real', 'Ctrl+0'), icon: 'none', separator: true, action: () => setZoom(100) },
          ],
        },
        {
          id: 'sidebar', label: 'Panel lateral', icon: radioIcon(sidebar),
          selected: sidebar, action: () => setSidebar((s) => !s),
        },
      ],
    },
    {
      label: 'Ayuda',
      items: [
        { id: 'keys', label: 'Atajos de teclado', icon: ico(Keyboard), popover: KeyboardTable },
        { id: 'docs', label: 'Documentación', icon: 'link', action: say('Abriendo documentación…') },
        {
          id: 'about', label: 'Acerca de', icon: ico(Info), separator: true, popover: (
            <div className="space-y-1">
              <p className="text-sm font-medium">Entra Auth POC</p>
              <p className="text-sm text-muted-foreground">Versión 1.0.0 · © 2026 Aceleradores</p>
            </div>
          ),
        },
      ],
    },
  ];

  return (
    <div className="w-full space-y-2">
      <nav aria-label="Menú principal" className="flex items-center gap-1 rounded-lg border bg-background px-1 py-1">
        {menus.map((m) => (
          <MenuTrigger key={m.label} items={m.items}>
            <Button variant="ghost" size="sm">{m.label}</Button>
          </MenuTrigger>
        ))}
      </nav>
      <p className="text-xs text-muted-foreground">
        Estado: vista <b>{view === 'grid' ? 'cuadrícula' : 'lista'}</b> · zoom <b>{zoom}%</b> · panel lateral <b>{sidebar ? 'visible' : 'oculto'}</b>
      </p>
    </div>
  );
}

function FindForm({ close }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const find = () => {
    if (!text.trim()) return;
    toast.success(`Buscando «${text.trim()}»`);
    close();
  };
  return (
    <div className="flex gap-2">
      <Input
        autoFocus
        placeholder="Texto a buscar"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && find()}
      />
      <Button size="sm" onClick={find} disabled={!text.trim()}>Buscar</Button>
    </div>
  );
}

// 3 · Submenús anidados
function NestedMenuDemo() {
  const toast = useToast();
  const move = (dest) => () => toast.success(`Movido a ${dest}`);
  const items = [
    {
      id: 'move', label: 'Mover a', icon: ico(FolderOpen), children: [
        { id: 'inbox', label: 'Bandeja de entrada', action: move('Bandeja de entrada') },
        {
          id: 'projects', label: 'Proyectos', children: [
            { id: 'alpha', label: 'Alpha', action: move('Proyectos › Alpha') },
            {
              id: 'beta', label: 'Beta', children: [
                { id: 'backlog', label: 'Backlog', action: move('Beta › Backlog') },
                { id: 'doing', label: 'En curso', action: move('Beta › En curso') },
                { id: 'done', label: 'Hecho', action: move('Beta › Hecho') },
              ],
            },
            { id: 'gamma', label: 'Gamma (archivado)', disabled: true },
          ],
        },
        { id: 'archive', label: 'Archivo', icon: ico(Archive), separator: true, action: move('Archivo') },
      ],
    },
    {
      id: 'share', label: 'Compartir', icon: ico(Share2), children: [
        { id: 'link', label: 'Copiar enlace', icon: ico(Link), action: () => toast.success('Enlace copiado') },
        { id: 'mail', label: 'Enviar por email', icon: ico(Mail), action: () => toast.success('Abriendo correo…') },
      ],
    },
    { id: 'fav', label: 'Añadir a favoritos', icon: ico(Star), separator: true, action: () => toast.success('Añadido a favoritos') },
  ];

  return (
    <MenuTrigger items={items}>
      <TriggerButton>Organizar</TriggerButton>
    </MenuTrigger>
  );
}

// 4 · Selección única
const SORTS = [
  { id: 'name', label: 'Nombre' },
  { id: 'date', label: 'Fecha de modificación' },
  { id: 'size', label: 'Tamaño' },
];

function SingleSelectDemo() {
  const [sort, setSort] = useState('date');
  const [dir, setDir] = useState('desc');
  const { mode, setMode } = useTheme();

  const sortItems = [
    ...SORTS.map((s) => ({
      id: s.id, label: s.label, icon: radioIcon(sort === s.id), selected: sort === s.id, action: () => setSort(s.id),
    })),
    { id: 'asc', label: 'Ascendente', icon: radioIcon(dir === 'asc'), selected: dir === 'asc', separator: true, action: () => setDir('asc') },
    { id: 'desc', label: 'Descendente', icon: radioIcon(dir === 'desc'), selected: dir === 'desc', action: () => setDir('desc') },
  ];

  const THEMES = [
    { id: 'light', label: 'Claro', icon: Sun },
    { id: 'dark', label: 'Oscuro', icon: Moon },
    { id: 'system', label: 'Sistema', icon: Monitor },
  ];
  const themeItems = THEMES.map((t) => ({
    id: t.id, label: t.label, icon: ico(t.icon), selected: mode === t.id, action: () => setMode(t.id),
  }));
  const current = THEMES.find((t) => t.id === mode) ?? THEMES[2];

  return (
    <>
      <MenuTrigger items={sortItems}>
        <TriggerButton>
          <ArrowUpDown className="size-4" />
          {SORTS.find((s) => s.id === sort).label} ({dir === 'asc' ? '↑' : '↓'})
        </TriggerButton>
      </MenuTrigger>
      <MenuTrigger items={themeItems}>
        <TriggerButton>{ico(current.icon)} Tema: {current.label}</TriggerButton>
      </MenuTrigger>
    </>
  );
}

// 5 · Selección múltiple
const STATUSES = [
  { id: 'active', label: 'Activos' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'blocked', label: 'Bloqueados' },
];

function MultiSelectDemo() {
  const [active, setActive] = useState(['active', 'pending']);
  const toggle = (id) => setActive((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const items = [
    ...STATUSES.map((s) => ({
      id: s.id, label: s.label, icon: radioIcon(active.includes(s.id)), action: () => toggle(s.id),
    })),
    { id: 'all', label: 'Seleccionar todos', icon: 'none', separator: true, disabled: active.length === STATUSES.length, action: () => setActive(STATUSES.map((s) => s.id)) },
    { id: 'none', label: 'Limpiar filtros', icon: 'clear', disabled: active.length === 0, action: () => setActive([]) },
  ];

  return (
    <>
      <MenuTrigger items={items}>
        <TriggerButton><Filter className="size-4" /> Filtrar ({active.length})</TriggerButton>
      </MenuTrigger>
      {active.length
        ? STATUSES.filter((s) => active.includes(s.id)).map((s) => <Badge key={s.id} variant="primary">{s.label}</Badge>)
        : <span className="text-sm text-muted-foreground">Sin filtros</span>}
    </>
  );
}

// 6 · Popovers dentro del menú
function PopoverItemsDemo() {
  const toast = useToast();
  const [tags, setTags] = useState(['review']);

  const items = [
    { id: 'rename', label: 'Renombrar', icon: ico(Pencil), popover: ({ close }) => <RenameForm close={close} /> },
    { id: 'invite', label: 'Invitar por email', icon: ico(Mail), popover: ({ close }) => <InviteForm close={close} /> },
    {
      id: 'tags', label: `Etiquetas (${tags.length})`, icon: ico(Tag),
      popover: ({ close }) => <TagPicker close={close} value={tags} onChange={setTags} />,
    },
    { id: 'props', label: 'Propiedades', icon: ico(Info), popover: PropertiesInfo },
    {
      id: 'delete', label: 'Eliminar', icon: ico(Trash2), separator: true,
      popover: ({ close }) => (
        <DeleteConfirm close={close} what="«Informe trimestral»" onConfirm={() => toast.success('Eliminado')} />
      ),
    },
  ];

  return (
    <>
      <MenuTrigger items={items}>
        <TriggerButton>Informe trimestral.pdf</TriggerButton>
      </MenuTrigger>
      {TAGS.filter((t) => tags.includes(t.id)).map((t) => (
        <Badge key={t.id}><span className={`mr-1 inline-block size-2 rounded-full ${t.color}`} />{t.label}</Badge>
      ))}
    </>
  );
}

// 7 · Menú contextual por fila
const INITIAL_USERS = [
  { id: 1, name: 'Raúl Castro', email: 'raul@empresa.com', role: 'admin', active: true, me: true },
  { id: 2, name: 'Lucía Martín', email: 'lucia@empresa.com', role: 'user', active: true },
  { id: 3, name: 'Jorge Pérez', email: 'jorge@empresa.com', role: 'user', active: false },
];

function RowMenuDemo() {
  const toast = useToast();
  const [users, setUsers] = useState(INITIAL_USERS);
  const update = (id, patch) => setUsers((us) => us.map((u) => (u.id === id ? { ...u, ...patch } : u)));

  const rowItems = (u) => [
    { id: 'view', label: 'Ver detalle', icon: 'eye', action: () => toast.success(`Detalle de ${u.name}`) },
    {
      id: 'role', label: 'Cambiar rol', icon: ico(Shield), disabled: u.me, children: [
        { id: 'admin', label: 'Administrador', icon: radioIcon(u.role === 'admin'), selected: u.role === 'admin', action: () => update(u.id, { role: 'admin' }) },
        { id: 'user', label: 'Usuario', icon: radioIcon(u.role === 'user'), selected: u.role === 'user', action: () => update(u.id, { role: 'user' }) },
      ],
    },
    u.active
      ? { id: 'deactivate', label: 'Desactivar', icon: 'x', disabled: u.me, action: () => update(u.id, { active: false }) }
      : { id: 'activate', label: 'Activar', icon: 'check', action: () => update(u.id, { active: true }) },
    {
      id: 'delete', label: 'Eliminar', icon: 'trash', separator: true, disabled: u.me,
      popover: ({ close }) => (
        <DeleteConfirm
          close={close}
          what={`a ${u.name}`}
          onConfirm={() => { setUsers((us) => us.filter((x) => x.id !== u.id)); toast.success(`${u.name} eliminado`); }}
        />
      ),
    },
  ];

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2">Nombre</th>
            <th className="px-3 py-2">Rol</th>
            <th className="px-3 py-2">Estado</th>
            <th className="px-3 py-2 w-10"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b last:border-0">
              <td className="px-3 py-2">
                <div className="font-medium">{u.name}{u.me && <span className="ml-1 text-muted-foreground">(tú)</span>}</div>
                <div className="text-xs text-muted-foreground">{u.email}</div>
              </td>
              <td className="px-3 py-2">{u.role === 'admin' ? 'Administrador' : 'Usuario'}</td>
              <td className="px-3 py-2">
                <Badge variant={u.active ? 'success' : 'default'}>{u.active ? 'Activo' : 'Inactivo'}</Badge>
              </td>
              <td className="px-3 py-2 text-right">
                <MenuTrigger items={rowItems(u)} placement="bottom-end">
                  <Button variant="ghost" size="icon" aria-label={`Acciones para ${u.name}`}>
                    <MoreHorizontal className="size-4" />
                  </Button>
                </MenuTrigger>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length < INITIAL_USERS.length && (
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => setUsers(INITIAL_USERS)}>Restaurar filas</Button>
      )}
    </div>
  );
}

// 8 · Menú de usuario con navegación
function UserMenuDemo() {
  const toast = useToast();
  const navigate = useNavigate();
  const { mode, setMode } = useTheme();
  const themeItem = (id, label, IconCmp) => ({
    id, label, icon: ico(IconCmp), selected: mode === id, action: () => setMode(id),
  });

  const items = [
    {
      id: 'card', label: 'Raúl Castro', icon: ico(User), popover: (
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">RC</div>
          <div>
            <p className="text-sm font-medium">Raúl Castro</p>
            <p className="text-xs text-muted-foreground">raul@empresa.com · Administrador</p>
          </div>
        </div>
      ),
    },
    { id: 'profile', label: 'Mi perfil', icon: ico(User), separator: true, action: () => navigate('/profile') },
    { id: 'users', label: 'Gestión de usuarios', icon: ico(Users), action: () => navigate('/admin/users') },
    { id: 'settings', label: 'Configuración', icon: ico(Settings), action: () => navigate('/admin/settings') },
    {
      id: 'theme', label: 'Tema', icon: ico(Sun), children: [
        themeItem('light', 'Claro', Sun),
        themeItem('dark', 'Oscuro', Moon),
        themeItem('system', 'Sistema', Monitor),
      ],
    },
    { id: 'help', label: 'Ayuda', icon: ico(CircleHelp), popover: KeyboardTable },
    { id: 'logout', label: 'Cerrar sesión', icon: ico(LogOut), separator: true, action: () => toast.success('Sesión cerrada (demo)') },
  ];

  return (
    <MenuTrigger items={items} placement="bottom-end">
      <Button variant="ghost" className="gap-2 rounded-full pl-1">
        <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">RC</span>
        Raúl
        <ChevronDown className="size-4 opacity-60" />
      </Button>
    </MenuTrigger>
  );
}

// 9 · Posiciones
function PlacementDemo() {
  const toast = useToast();
  const items = [
    { id: 'a', label: 'Primera opción', action: () => toast.success('Primera opción') },
    { id: 'b', label: 'Segunda opción', action: () => toast.success('Segunda opción') },
    { id: 'c', label: 'Con submenú', children: [{ id: 'c1', label: 'Se abre a la derecha (o a la izquierda si no cabe)' }] },
  ];
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <MenuTrigger items={items}>
        <TriggerButton>Por defecto</TriggerButton>
      </MenuTrigger>
      <MenuTrigger items={items} placement="bottom-end">
        <TriggerButton>bottom-end</TriggerButton>
      </MenuTrigger>
      <MenuTrigger items={items} placement="top-end">
        <TriggerButton>top-end</TriggerButton>
      </MenuTrigger>
    </div>
  );
}

// 10 · Teclado
function KeyboardDemo() {
  const toast = useToast();
  const items = [
    { id: 'one', label: 'Uno', action: () => toast.success('Uno') },
    { id: 'two', label: 'Dos (deshabilitado, se salta)', disabled: true },
    { id: 'three', label: 'Tres', children: [
      { id: 'a', label: 'Tres · A', action: () => toast.success('Tres · A') },
      { id: 'b', label: 'Tres · B', action: () => toast.success('Tres · B') },
    ] },
    { id: 'four', label: 'Cuatro (popover)', popover: <Button size="sm" variant="outline">Botón enfocable</Button> },
  ];
  return (
    <div className="flex w-full flex-wrap items-start gap-6">
      <MenuTrigger items={items}>
        <TriggerButton>Pruébame con el teclado</TriggerButton>
      </MenuTrigger>
      {KeyboardTable}
    </div>
  );
}

/* ==============================================================
   Escenarios
   ============================================================== */

const sections = [
  {
    title: '1. Menú desde un botón',
    description: 'Cualquier elemento enfocable sirve de disparador. Iconos por nombre (registrados en ui.jsx) o como nodo, separadores y opciones deshabilitadas.',
    demo: <BasicMenuDemo />,
  },
  {
    title: '2. Barra de menú principal',
    description: 'Varios MenuTrigger en fila forman una barra estilo aplicación de escritorio, con atajos, submenús, opciones de estado (Ver) y popovers (Buscar, Ayuda).',
    demo: <MenuBarDemo />,
  },
  {
    title: '3. Submenús anidados',
    description: 'children admite cualquier profundidad. Cada submenú se abre a la derecha y, si no cabe, a la izquierda.',
    demo: <NestedMenuDemo />,
  },
  {
    title: '4. Selección única',
    description: 'selected resalta la opción activa e icon="check" / "none" mantiene alineadas las etiquetas. El menú de tema cambia el tema real de la aplicación.',
    demo: <SingleSelectDemo />,
  },
  {
    title: '5. Selección múltiple',
    description: 'Cada acción alterna un valor. El menú se cierra al seleccionar: para marcar varias opciones de una vez, mejor un popover (ver «Etiquetas» en el ejemplo 6).',
    demo: <MultiSelectDemo />,
  },
  {
    title: '6. Popovers dentro del menú',
    description: 'popover muestra contenido libre junto al ítem: formularios, selectores, información o confirmaciones. Recibe close() para cerrar todo el menú.',
    demo: <PopoverItemsDemo />,
  },
  {
    title: '7. Menú contextual por fila',
    description: 'Los ítems se generan por fila según el estado del registro (activar/desactivar, rol actual) y se deshabilitan para el propio usuario.',
    demo: <RowMenuDemo />,
  },
  {
    title: '8. Menú de usuario con navegación',
    description: 'Las acciones pueden navegar con useNavigate. Incluye una tarjeta de usuario en popover y un submenú de tema.',
    demo: <UserMenuDemo />,
  },
  {
    title: '9. Posiciones',
    description: 'placement="" alinea a la izquierda, "bottom-end" / "top-end" al borde derecho. Si no cabe debajo, se abre encima.',
    demo: <PlacementDemo />,
  },
  {
    title: '10. Teclado y accesibilidad',
    description: 'Roles ARIA menu/menuitem, foco gestionado y navegación completa con teclado. El foco vuelve al botón al cerrar.',
    demo: <KeyboardDemo />,
  },
];

export default function MenuExamplesPage() {
  return (
    <div className="mx-auto space-y-4 p-4">
      <h1 className="text-3xl font-bold">Ejemplos de menús</h1>
      <p className="text-muted-foreground">
        Referencia práctica de cómo usar el componente <code className="bg-muted px-2 py-1 rounded text-sm">MenuTrigger</code> en distintos escenarios.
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
