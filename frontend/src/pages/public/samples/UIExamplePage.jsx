import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Icon, Card, Button, SectionHeader, Badge, EmptyState, LoadingState, ErrorBanner,
  Field, Input, Textarea, Select, Switch, Checkbox, Modal, ConfirmDialog, useToast
} from '@/components/ui/ui';;

export default function UIExamplePage() {

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showEmpty, setShowEmpty] = useState(true);
  const [showError, setShowError] = useState(false);
  const [switchVal, setSwitchVal] = useState(false);
  const [checkboxVal, setCheckboxVal] = useState(false);
  const [selectedRole, setSelectedRole] = useState('admin');
  const [inputVal, setInputVal] = useState('');
  const toast = useToast();

  const handleDelete = async () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setConfirmOpen(false);
      toast?.success('Elemento eliminado correctamente');
    }, 1000);
  };

  const handleError = () => {
    setShowError(true);
    setTimeout(() => setShowError(false), 5000);
  };

  return (
    <div className="mx-auto space-y-4 p-4">
      <h1 className="text-3xl font-bold">Casos de Uso - Componentes UI</h1>
      <p className="text-muted-foreground">
        Referencia práctica de cómo usar los componentes disponibles en <code className="bg-muted px-2 py-1 rounded text-sm">ui.jsx</code>
      </p>

      {/* Botones */}
      <Card>
        <SectionHeader
          title="Botones"
          description="Variantes: primary, outline, ghost, destructive. Tamaños: sm, md, icon"
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Primario</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Eliminar</Button>
          <Button size="sm">Pequeño</Button>
          <Button size="icon"><Icon name="refresh" /></Button>
          <Button loading>Cargando</Button>
          <Button disabled>Deshabilitado</Button>
        </div>
      </Card>

      {/* Badges */}
      <Card>
        <SectionHeader
          title="Badges"
          description="Etiquetas con distintos estados"
        />
        <div className="flex flex-wrap gap-2">
          <Badge variant="default">Por defecto</Badge>
          <Badge variant="success">Éxito</Badge>
          <Badge variant="warning">Advertencia</Badge>
          <Badge variant="primary">Primario</Badge>
        </div>
      </Card>

      {/* Modales y Dialogs */}
      <Card>
        <SectionHeader
          title="Modales y Dialogs"
          description="Componentes para mostrar contenido modal"
          actions={
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setModalOpen(true)}>Abrir Modal</Button>
              <Button size="sm" onClick={() => setConfirmOpen(true)}>Confirmar</Button>
            </div>
          }
        />
        <p className="text-sm text-muted-foreground">
          Haz clic en los botones superiores para ver Modal, Drawer y ConfirmDialog en acción.
        </p>
      </Card>

      {/* Estados de UI */}
      <Card>
        <SectionHeader
          title="Estados de UI"
          description="EmptyState, LoadingState, ErrorBanner"
          actions={
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setShowEmpty(!showEmpty)}>Toggle Empty</Button>
              <Button size="sm" onClick={() => setLoading(!loading)}>Toggle Loading</Button>
              <Button size="sm" onClick={handleError}>Mostrar Error</Button>
            </div>
          }
        />
        <div className="space-y-4 border rounded-lg p-4 bg-muted/50">
          {showError && (
            <ErrorBanner
              error={{ message: 'Ha ocurrido un error al procesar tu solicitud.' }}
              onRetry={() => setShowError(false)}
            />
          )}
          {loading ? (
            <LoadingState label="Cargando datos..." />
          ) : showEmpty ? (
            <EmptyState>No hay elementos para mostrar</EmptyState>
          ) : (
            <p className="text-sm text-muted-foreground py-10">Los datos se cargarían aquí</p>
          )}
        </div>
      </Card>

      {/* Formularios */}
      <Card>
        <SectionHeader
          title="Componentes de Formulario"
          description="Input, Textarea, Select, Switch, Checkbox"
        />
        <div className="space-y-4">
          <Field label="Nombre de Usuario" htmlFor="username" hint="Ingresa tu nombre de usuario">
            <Input
              id="username"
              placeholder="juan_perez"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
          </Field>

          <Field label="Rol" htmlFor="role">
            <Select id="role" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
              <option value="admin">Administrador</option>
              <option value="user">Usuario</option>
              <option value="viewer">Solo lectura</option>
            </Select>
          </Field>

          <Field label="Descripción" htmlFor="desc" hint="Describe brevemente tu perfil">
            <Textarea id="desc" placeholder="Escribe algo sobre ti..." rows="3" />
          </Field>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Switch checked={switchVal} onChange={setSwitchVal} label="Notificaciones" />
              <span className="text-sm">Recibir notificaciones</span>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox checked={checkboxVal} onChange={(e) => setCheckboxVal(e.target.checked)} />
              <span className="text-sm">Aceptar términos y condiciones</span>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="checkbox-switch-1" switch checked={checkboxVal} onChange={(e) => setCheckboxVal(e.target.checked)} />
              <label className="text-sm" htmlFor="checkbox-switch-1">
                Aceptar términos y condiciones
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabla de Referencia */}
      <Card>
        <SectionHeader
          title="Referencia de Iconos Disponibles"
          description="Todos los iconos de lucide-react disponibles"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['refresh', 'plus', 'trash', 'edit', 'search', 'play', 'eye', 'x', 'link', 'clear', 'expand'].map((iconName) => (
            <div key={iconName} className="flex items-center gap-2 p-2 rounded border bg-muted/50">
              <Icon name={iconName} className="text-primary" />
              <span className="text-sm">{iconName}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Utilidades */}
      <Card>
        <SectionHeader
          title="Utilidades Disponibles"
          description="Funciones helper para uso común"
        />
        <div className="space-y-3 text-sm">
          <div className="p-3 bg-muted/50 rounded border">
            <code className="text-primary">inputClass</code>
            <p className="text-xs text-muted-foreground mt-1">Clases predefinidas para inputs, textareas y selects</p>
          </div>
          <div className="p-3 bg-muted/50 rounded border">
            <code className="text-primary">fmtDate(value)</code>
            <p className="text-xs text-muted-foreground mt-1">Formatea fechas al formato local (ej: es-ES)</p>
          </div>
          <div className="p-3 bg-muted/50 rounded border">
            <code className="text-primary">useToast()</code>
            <p className="text-xs text-muted-foreground mt-1">Hook para mostrar notificaciones. Métodos: success(), error()</p>
          </div>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Ejemplo de Modal" size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={() => setModalOpen(false)}>Guardar</Button>
          </>
        }>
        <div className="space-y-4">
          <Field label="Email" htmlFor="email-modal">
            <Input id="email-modal" placeholder="tu@email.com" />
          </Field>
          <Field label="Mensaje" hint="Máximo 500 caracteres" htmlFor="msg">
            <Textarea id="msg" placeholder="Escribe aquí..." />
          </Field>
        </div>
      </Modal>
      
      <ConfirmDialog
        open={confirmOpen}
        title="Confirmar acción"
        message="¿Estás seguro de que deseas eliminar este elemento? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        busy={loading}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />

    </div>
  );
}
