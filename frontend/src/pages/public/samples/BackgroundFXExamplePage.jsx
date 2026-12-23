import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { BACKGROUND_EFFECTS, BackgroundComponent, CAMERA_MODES } from '@/components/layout/BackgroundFX';
import { Button, Input, Card, Field, Icon, SectionHeader, Switch, useToast } from '@/components/ui/ui';
import { MenuTrigger } from '@/components/ui/MenuTrigger';
import ComboBox from '@/components/ui/ComboBox';

const DEFAULTS = {
  speed: 1, density: 1, opacity: 0.7, fps: 30, resolution: 0.6,
  colors: ['#38bdf8', '#818cf8', '#34d399', '#f472b6'],
  background: '#09090b', // opaco: los efectos con estela necesitan un color sólido
  blend: 'lighter', interactive: true, camera: 'drift', cameraStrength: 1,
  text: 'Texto de ejemplo',
};

const SLIDERS = [
  ['speed', 'Velocidad', 0, 3, 0.1],
  ['density', 'Densidad', 0.3, 3, 0.1],
  ['opacity', 'Opacidad', 0.05, 1, 0.05],
  ['resolution', 'Resolución', 0.2, 1, 0.05],
  ['fps', 'FPS máximos', 5, 60, 5],
  ['cameraStrength', 'Intensidad de cámara', 0, 2, 0.1],
];

const CAMERA_LABELS = { off: 'Fija', drift: 'Deriva suave', director: 'Director', interactive: 'Parallax con ratón' };
const BLEND_LABELS = { lighter: 'Aditiva (fondos oscuros)', 'source-over': 'Normal (fondos claros)' };

const effectLabel = (id) => (id.startsWith('shader') ? `${id.slice(6)} (GPU)` : id);
const EFFECT_OPTIONS = BACKGROUND_EFFECTS.map((id) => ({ value: id, label: effectLabel(id), data: effectLabel(id) }));

function OptionMenu({ value, labels, options, onChange, ariaLabel }) {
  const items = options.map((id) => ({
    label: labels[id] ?? id,
    value: id,
    icon: value === id ? 'check' : 'none',
    selected: value === id,
    action: () => onChange(id),
  }));
  return (
    <MenuTrigger items={items}>
      <Button type="button" variant="outline" className="w-full justify-between" aria-label={ariaLabel}>
        <span className="inline-flex w-full items-center justify-between gap-2">
          {labels[value] ?? value}
          <ChevronDown className="size-4" />
        </span>
      </Button>
    </MenuTrigger>
  );
}

export default function BackgroundFXExamplePage() {
  const toast = useToast();
  const [effect, setEffect] = useState('shaderMeta');
  const [config, setConfig] = useState(DEFAULTS);
  const [open, setOpen] = useState(true);

  const set = (key, value) => setConfig((c) => ({ ...c, [key]: value }));
  const setColor = (i, value) => set('colors', config.colors.map((c, j) => (j === i ? value : c)));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ effect, config }, null, 2));
      toast.success('Configuración copiada');
    } catch {
      toast.error('No se pudo copiar la configuración');
    }
  };

  return (
    <Card>
      <SectionHeader title="Efectos de fondo" description="Visor y configurador de BackgroundFX" />
      <div className="flex h-[70vh] min-h-112 overflow-hidden rounded-xl border">
        <div className="relative min-w-0 flex-1" style={{ background: config.background }}>
          <BackgroundComponent effect={effect} config={config} />
        </div>

        <aside className={`flex shrink-0 flex-col border-l bg-card ${open ? 'w-78 max-w-[75%]' : 'w-12'}`}>
          <div className="flex items-center justify-between border-b p-2">
            {open && <span className="pl-2 text-sm font-semibold">Configuración</span>}
            <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-expanded={open}
              aria-label={open ? 'Ocultar controles' : 'Mostrar controles'}>
              <Icon name="expand" className={open ? '-rotate-90' : 'rotate-90'} />
            </Button>
          </div>

          {open && (
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <Field label="Texto" htmlFor="particle-text" hint="Introduce el texto para el efecto">
                <Input
                  id="particle-text"
                  placeholder="Texto de ejemplo para el efecto"
                  value={config.text}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, text: e.target.value }))
                  }
                />
              </Field>
              <Field label="Efecto" htmlFor="fx">
                <ComboBox id="fx" name="fx" className="w-full" options={EFFECT_OPTIONS}
                  resolve={(text) => text} value={effect} onChange={setEffect} />
              </Field>

              <Field 
                label="Cámara" 
                inline
                className="flex-row-reverse"
                hint="Matrix, starfield y flowfield la ignoran." >
                <OptionMenu value={config.camera} labels={CAMERA_LABELS} options={CAMERA_MODES}
                  onChange={(v) => set('camera', v)} ariaLabel="Cámara" />
              </Field>

              {SLIDERS.map(([key, label, min, max, step]) => (
                <Field key={key} label={`${label}: ${config[key]}`} htmlFor={key}>
                  <input id={key} type="range" className="w-full accent-primary" min={min} max={max} step={step}
                    value={config[key]} onChange={(e) => set(key, Number(e.target.value))} />
                </Field>
              ))}

              <Field label="Colores" hint="Los efectos GPU usan los tres primeros.">
                <div className="flex gap-2">
                  {config.colors.map((c, i) => (
                    <input key={i} type="color" value={c} aria-label={`Color ${i + 1}`}
                      className="h-8 w-full cursor-pointer" onChange={(e) => setColor(i, e.target.value)} />
                  ))}
                </div>
              </Field>

              <Field label="Color de fondo" htmlFor="bg">
                <input id="bg" type="color" value={config.background} className="h-8 w-full cursor-pointer"
                  onChange={(e) => set('background', e.target.value)} />
              </Field>

              <Field label="Mezcla" 
                hint="Afecta a metaballs y aurora."
                inline
                className="flex-row-reverse"
                >
                <OptionMenu value={config.blend} labels={BLEND_LABELS} options={Object.keys(BLEND_LABELS)}
                  onChange={(v) => set('blend', v)} ariaLabel="Mezcla" 
                />
              </Field>

              <div className="flex items-center justify-between text-sm font-medium">
                Interacción con el ratón
                <Switch label="Interacción con el ratón" checked={config.interactive} onChange={(v) => set('interactive', v)} />
              </div>

              <div className="flex gap-2">
                <Button size="sm" onClick={copy}>Copiar JSON</Button>
                <Button size="sm" variant="outline" onClick={() => setConfig(DEFAULTS)}>Restablecer</Button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </Card>
  );
}
